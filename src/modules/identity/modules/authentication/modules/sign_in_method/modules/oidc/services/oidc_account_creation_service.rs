use laravel::str::Uuid;

use super::{OidcSignInCreationService, OidcSignInQueryService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::SignInMethodQueryService;
use crate::modules::identity::modules::user::{UserCreationOnBehalfService, UserIdentityService, UserNewInput};

/// Finding or making an account from a provider's verified profile: the account the verified email already has (the same person through another provider),
/// else a new one.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcAccountCreationService;

impl OidcAccountCreationService {
    /// The user linked to the provider (the one with that email, or a new one); nothing when there is no verified email.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn from_profile(
        actor: &Actor,
        provider: &str,
        subject: &str,
        verified_email: Option<&str>,
        name: Option<&str>,
    ) -> laravel::Result<Option<Uuid>> {
        let Some(email) = verified_email else {
            return Ok(None);
        };
        // The same person through another provider: the verified email finds their account, and this provider is linked to it too.
        if let Some(identity) = UserIdentityService::find_by_email(email).await? {
            // An existing account is linked by its email only where that email is vouched for: a provider already vouched for it, or nobody got in with a credential
            // of their own (a password): somebody could have signed up with a victim's email and a password of their own, and would keep it.
            let vouched = OidcSignInQueryService::has_a_link(identity.id).await?
                || !SignInMethodQueryService::has_a_credential_of_their_own(identity.id).await?;
            if !vouched {
                return Ok(None);
            }
            OidcSignInCreationService::link(actor, identity.id, provider, subject).await?;
            return Ok(Some(identity.id));
        }
        let input: UserNewInput = serde_json::from_value(serde_json::json!({
            "name": name.unwrap_or(email),
            "email": email,
        }))?;
        let identity = UserCreationOnBehalfService::new(actor).register(input).await?;
        OidcSignInCreationService::link(actor, identity.id, provider, subject).await?;
        Ok(Some(identity.id))
    }
}
