use laravel::auth::social::{self, Provider};
use laravel::prelude::Redirect;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationService, OidcSignInQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Reaching a provider, for an actor: it asks the authorization service and the method's own rule first.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSignInQueryOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcSignInQueryOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Sends the visitor to the provider. Not found where OIDC is not switched on.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn redirect(
        &self,
        provider: Provider,
    ) -> laravel::Result<Redirect> {
        laravel::abort_unless(
            ActionCheck::first_refusal([
                OidcAuthorizationService::may_sign_in_any_oidc(self.actor),
                OidcSignInQueryService::can_sign_in(),
            ])
            .is_allowed(),
            404,
        )?;
        social::redirect(provider)
    }
}
