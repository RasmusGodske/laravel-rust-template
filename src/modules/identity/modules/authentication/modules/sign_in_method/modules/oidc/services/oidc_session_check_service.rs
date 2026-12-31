use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::authentication::AuthenticationConfig;
use crate::modules::identity::modules::authentication::UserSessionUpdateService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcRefreshOutcome, OidcSessionCheckRun,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcSessionEnded;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::jobs::OIDC_SESSION_CHECK_JOB;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationCodeFlowService, OidcProviderQueryService, OidcRefreshTokenDeletionService,
    OidcRefreshTokenQueryService, OidcRefreshTokenUpdateService,
};

/// How many people one run asks the provider about: a run that finds more leaves the rest for the next.
const PEOPLE_PER_RUN: u64 = 50;

/// A person who is taken out of the company's sign-in (the group, the account) is let in by this service for as long as their session lives, which is
/// weeks. This asks the provider from time to time, with the refresh token it gave at sign-in, whether the person may still sign in, and ends the sessions
/// they started through it when it says no. Sessions started another way (a password) are not touched. It does the work with base services, for nobody.
pub struct OidcSessionCheckService;

impl OidcSessionCheckService {
    pub async fn run() -> laravel::Result<OidcSessionCheckRun> {
        let minutes = laravel::config().section::<AuthenticationConfig>().oidc_recheck_minutes;
        let mut run = OidcSessionCheckRun {
            still_let_in: 0,
            ended: 0,
            unknown: 0,
        };
        if minutes <= 0 {
            return Ok(run);
        }
        for row in OidcRefreshTokenQueryService::due(minutes, PEOPLE_PER_RUN).await? {
            let Some(provider) = OidcProviderQueryService::find_active(&row.provider).await? else {
                // The provider is gone or switched off: there is no one to ask, and the sign-in itself is refused there.
                continue;
            };
            let token = row.refresh_token_encrypted.to_string();
            match OidcAuthorizationCodeFlowService::refresh(&provider, &token).await {
                OidcRefreshOutcome::Still { rotated } => {
                    OidcRefreshTokenUpdateService::checked(row, rotated.map(|grant| grant.refresh_token)).await?;
                    run.still_let_in += 1;
                }
                OidcRefreshOutcome::Ended => {
                    let (user_id, provider_key) = (row.user_id, row.provider.clone());
                    laravel::db::transaction(async |_| {
                        UserSessionUpdateService::revoke_of_user_by_method(user_id, "oidc").await?;
                        OidcRefreshTokenDeletionService::delete(row).await?;
                        ActivityCreationService::record_by_schedule(
                            OIDC_SESSION_CHECK_JOB,
                            &OidcSessionEnded {
                                provider: provider_key.clone(),
                                user_id: user_id.to_string(),
                            },
                        )
                        .await?;
                        Ok::<_, laravel::Error>(())
                    })
                    .await?;
                    crate::log_event!(
                        info,
                        "oidc.session_ended",
                        provider = %provider.key,
                        user = %user_id,
                        "the provider no longer lets the person in: their sessions through it ended"
                    );
                    run.ended += 1;
                }
                OidcRefreshOutcome::Unknown => {
                    crate::log_event!(
                        warn,
                        "oidc.session_check_unknown",
                        provider = %provider.key,
                        "the provider gave no answer about a person: asked again at the next run"
                    );
                    run.unknown += 1;
                }
            }
        }
        Ok(run)
    }
}
