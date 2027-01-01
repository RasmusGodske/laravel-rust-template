use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::config::OidcSessionCheckConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcRefreshOutcome, OidcSessionCheckRun,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcSessionEnded;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::jobs::OIDC_SESSION_CHECK_JOB;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcProviderQueryService, OidcRefreshGrantService, OidcRefreshTokenDeletionService, OidcRefreshTokenQueryService,
    OidcRefreshTokenUpdateService,
};
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, UserSessionUpdateService};

/// A person who is taken out of the company's sign-in (the group, the account) is let in by this service for as long as their session lives, which is
/// weeks. This asks the provider from time to time, with the refresh token it gave at sign-in, whether the person may still sign in, and ends the sessions
/// they started through it when it says no. Sessions started another way (a password) are not touched. It does the work with base services, for nobody.
pub struct OidcSessionCheckService;

impl OidcSessionCheckService {
    pub async fn run() -> laravel::Result<OidcSessionCheckRun> {
        let (minutes, people_per_run) = {
            let settings = laravel::config();
            let config = settings.section::<OidcSessionCheckConfig>();
            (config.minutes, config.people_per_run)
        };
        let mut run = OidcSessionCheckRun::default();
        if minutes <= 0 {
            return Ok(run);
        }
        for row in OidcRefreshTokenQueryService::due(minutes, people_per_run).await? {
            // A person with no session left through the provider has nothing to end: the token is of no use, and is not kept for ever.
            if !CurrentSessionQueryService::has_live_session_started_with(row.user_id, "oidc").await? {
                OidcRefreshTokenDeletionService::delete(row).await?;
                run.forgotten_count += 1;
                continue;
            }
            let Some(provider) = OidcProviderQueryService::find_active(&row.provider).await? else {
                // The provider is switched off: there is no one to ask, and the sign-in itself is refused there. It counts as looked at, so that these rows do
                // not fill every run and keep the people behind them from being reached.
                OidcRefreshTokenUpdateService::mark_checked(row, None).await?;
                continue;
            };
            let token = row.refresh_token_encrypted.to_string();
            match OidcRefreshGrantService::ask(&provider, &token).await {
                OidcRefreshOutcome::StillLetIn { new_token } => {
                    OidcRefreshTokenUpdateService::mark_checked(row, new_token.map(|token| token.value)).await?;
                    run.still_let_in_count += 1;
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
                    run.ended_count += 1;
                }
                OidcRefreshOutcome::Unknown => {
                    // Asked, and no answer: it is asked again after the interval, and the people behind it are reached in this run's successors.
                    OidcRefreshTokenUpdateService::mark_checked(row, None).await?;
                    crate::log_event!(
                        warn,
                        "oidc.session_check_unknown",
                        provider = %provider.key,
                        "the provider gave no answer that says whether a person may still sign in (it could not be reached, or it answered with an error of its own): nothing was decided, and it is asked again at the next run. If this repeats, check the client's settings at the provider: its secret, and that it allows refresh tokens and the offline_access scope"
                    );
                    run.unknown_count += 1;
                }
            }
        }
        Ok(run)
    }
}
