use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;

use super::{OidcFakeProviderService, OidcSignInCreationService, OidcSignInQueryService};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcRefusalReason;
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Linking the fake provider to the user it was asked to be.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcFakeLinkCreationService;

impl OidcFakeLinkCreationService {
    /// Whether the fake provider exists here: only where the app does not run in production, whoever asks.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn can_sign_in_as()
    -> ActionCheck {
        if OidcFakeProviderService::available() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(OidcRefusalReason::FakeUnavailable)
        }
    }

    /// The user with this email, linked to the fake provider the first time; nothing when nobody has the email.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn link_chosen(
        actor: &Actor,
        email: &str,
    ) -> laravel::Result<Option<Uuid>> {
        if !Self::can_sign_in_as().is_allowed() {
            return Ok(None);
        }
        let Some(identity) = UserIdentityService::find_by_email(email).await? else {
            return Ok(None);
        };
        let subject = identity.id.to_string();
        if OidcSignInQueryService::user_for(OidcFakeProviderService::PROVIDER, &subject)
            .await?
            .is_none()
        {
            OidcSignInCreationService::link(actor, identity.id, OidcFakeProviderService::PROVIDER, &subject).await?;
        }
        Ok(Some(identity.id))
    }
}
