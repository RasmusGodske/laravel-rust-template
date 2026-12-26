use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::RegistrationOutcome;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::{
    RegistrationCreationService, SignInMethodAuthorizationService, SignInMethodQueryService,
};
use crate::modules::identity::modules::user::UserNewInput;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Creating users for an actor: it asks the authorization service, then the project's own rule, then calls the creation service.
pub struct RegistrationCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> RegistrationCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// The key of the method a person has proved themselves with when an account is made by signing up (the one that takes the form's secret), if any.
    #[must_use]
    pub fn key_of_the_method_taking_the_sign_up_secret(&self) -> Option<&'static str> {
        SignInMethodQueryService::key_of_the_method_taking_the_sign_up_secret()
    }

    /// May this actor create users, and does the project let an admin? A menu hides it on a refusal.
    pub async fn invite_any_check(&self) -> laravel::Result<ActionCheck> {
        Ok(ActionCheck::first_refusal([
            SignInMethodAuthorizationService::may_invite_any_account(self.actor),
            RegistrationCreationService::can_invite().await?,
        ]))
    }

    /// Someone creates their own account. Only when `AUTH_SIGN_UP` is `open` or `both`.
    pub async fn sign_up(&self, input: UserNewInput, password: Option<&str>) -> laravel::Result<RegistrationOutcome> {
        if !ActionCheck::first_refusal([
            SignInMethodAuthorizationService::may_sign_up_any_account(self.actor),
            RegistrationCreationService::can_sign_up().await?,
        ])
        .is_allowed()
        {
            return Ok(RegistrationOutcome::Refused);
        }
        RegistrationCreationService::sign_up(self.actor, input, password).await
    }

    /// An admin creates a user. Only when `AUTH_SIGN_UP` is `invite_only` or `both`.
    pub async fn invite(&self, input: UserNewInput) -> laravel::Result<RegistrationOutcome> {
        if !self.invite_any_check().await?.is_allowed() {
            return Ok(RegistrationOutcome::Refused);
        }
        RegistrationCreationService::invite(self.actor, input).await
    }
}
