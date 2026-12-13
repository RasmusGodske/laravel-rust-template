use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::AuthenticationConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcSignIn;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Every read of OIDC links.
pub struct OidcSignInQueryService;

impl OidcSignInQueryService {
    /// Whether OIDC is a way to sign in here: a project switches methods on in config, whoever asks.
    pub fn can_sign_in() -> ActionCheck {
        if laravel::config()
            .section::<AuthenticationConfig>()
            .method_enabled("oidc")
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(OidcRefusalReason::SignInDisabled)
        }
    }

    /// The user linked to a provider's user id, or nothing. Never looks at an email.
    pub async fn user_for(provider: &str, subject: &str) -> laravel::Result<Option<Uuid>> {
        if !Self::can_sign_in().is_allowed() {
            return Ok(None);
        }
        Ok(Self::find(provider, subject).await?.map(|row| row.user_id))
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn find(
        provider: &str,
        subject: &str,
    ) -> laravel::Result<Option<OidcSignIn>> {
        OidcSignIn::first_where(OidcSignIn::provider.eq(provider) & OidcSignIn::subject.eq(subject)).await
    }
}
