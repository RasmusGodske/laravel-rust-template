use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationService, OidcFakeLinkCreationService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The fake provider's "sign in as" form, for an actor: it asks the authorization service and the method's own rule first.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcFakeChoiceQueryOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcFakeChoiceQueryOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// The token the form posts back. Not found where the fake provider does not exist.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn form_token(
        &self,
    ) -> laravel::Result<String> {
        laravel::abort_unless(
            ActionCheck::first_refusal([
                OidcAuthorizationService::may_sign_in_any_fake_oidc(self.actor),
                OidcFakeLinkCreationService::can_sign_in_as(),
            ])
            .is_allowed(),
            404,
        )?;
        laravel::session::csrf_token()
    }
}
