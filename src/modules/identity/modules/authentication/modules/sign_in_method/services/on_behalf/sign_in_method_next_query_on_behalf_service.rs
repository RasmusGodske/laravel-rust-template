use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodNextAnswer;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::{
    SignInMethodAuthorizationService, SignInMethodNextQueryService,
};

/// The first step of the sign-in page, for an actor (a guest): what comes next for an address.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) struct SignInMethodNextQueryOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> SignInMethodNextQueryOnBehalfService<'a> {
    #[must_use]
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Goes where a method says the address goes, or on to the ways that take the address. Refused with the framework's 403 for an actor that may not ask.
    pub async fn answer(&self, email: &str) -> laravel::Result<SignInMethodNextAnswer> {
        if !SignInMethodAuthorizationService::may_ask_next_any_address(self.actor).is_allowed() {
            return Err(laravel::abort(403));
        }
        SignInMethodNextQueryService::for_address(email).await
    }
}
