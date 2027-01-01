use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcSignIn;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Every read of OIDC links.
pub struct OidcSignInQueryService;

impl OidcSignInQueryService {
    /// Whether OIDC is a way to sign in here: a project switches methods on in config, whoever asks.
    pub async fn can_sign_in() -> laravel::Result<ActionCheck> {
        if SignInSettingQueryService::current().await?.method_enabled("oidc") {
            Ok(ActionCheck::allowed())
        } else {
            Ok(ActionCheck::refused(OidcRefusalReason::SignInDisabled))
        }
    }

    /// The user linked to a provider's user id, or nothing. Never looks at an email.
    pub async fn user_for(provider: &str, subject: &str) -> laravel::Result<Option<Uuid>> {
        if !Self::can_sign_in().await?.is_allowed() {
            return Ok(None);
        }
        Ok(Self::find(provider, subject).await?.map(|row| row.user_id))
    }

    /// The keys of the providers the user is connected to.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn linked_provider_keys(
        user_id: Uuid,
    ) -> laravel::Result<Vec<String>> {
        Ok(OidcSignIn::query()
            .filter(OidcSignIn::user_id.eq(user_id))
            .get()
            .await?
            .into_iter()
            .map(|row| row.provider)
            .collect())
    }

    /// Whether the user has a link to any provider: a provider has vouched for their email.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn has_a_link(
        user_id: Uuid,
    ) -> laravel::Result<bool> {
        Ok(OidcSignIn::first_where(OidcSignIn::user_id.eq(user_id))
            .await?
            .is_some())
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn find(
        provider: &str,
        subject: &str,
    ) -> laravel::Result<Option<OidcSignIn>> {
        OidcSignIn::first_where(OidcSignIn::provider.eq(provider) & OidcSignIn::subject.eq(subject)).await
    }
}
