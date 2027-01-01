use laravel::model::create;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::config::OidcSessionCheckConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcRefreshToken;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a refresh token is first kept.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenCreationService;

impl OidcRefreshTokenCreationService {
    /// May a token be kept at all? Not where the check that uses it is off: a long-lived secret nobody uses is not kept. Whether anyone is involved does not change that.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn can_keep()
    -> ActionCheck {
        if laravel::config().section::<OidcSessionCheckConfig>().minutes > 0 {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(OidcRefusalReason::SessionCheckOff)
        }
    }

    /// Keeps the token a provider gave a person at their first sign-in through it.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn create(
        user_id: Uuid,
        provider: &str,
        subject: &str,
        token: &str,
    ) -> laravel::Result<()> {
        if Self::can_keep().refusal.is_some() {
            return Ok(());
        }
        create!(OidcRefreshToken {
            user_id,
            provider,
            subject,
            refresh_token_encrypted: token.to_owned(),
            checked_at: laravel::now(),
        })
        .await?;
        Ok(())
    }
}
