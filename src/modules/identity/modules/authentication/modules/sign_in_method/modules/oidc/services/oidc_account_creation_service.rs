use laravel::str::Uuid;

use super::OidcSignInCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::{UserCreationOnBehalfService, UserIdentityService, UserNewInput};

/// Making an account from a provider's verified profile, when sign-up is open.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcAccountCreationService;

impl OidcAccountCreationService {
    /// The new user, linked to the provider; nothing when there is no verified email or the email is taken.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn from_profile(
        provider: &str,
        subject: &str,
        verified_email: Option<&str>,
        name: Option<&str>,
    ) -> laravel::Result<Option<Uuid>> {
        let Some(email) = verified_email else {
            return Ok(None);
        };
        if UserIdentityService::find_by_email(email).await?.is_some() {
            return Ok(None);
        }
        let input: UserNewInput = serde_json::from_value(serde_json::json!({
            "name": name.unwrap_or(email),
            "email": email,
        }))?;
        let identity = UserCreationOnBehalfService::new(&Actor::anonymous())
            .register(input)
            .await?;
        OidcSignInCreationService::link(identity.id, provider, subject).await?;
        Ok(Some(identity.id))
    }
}
