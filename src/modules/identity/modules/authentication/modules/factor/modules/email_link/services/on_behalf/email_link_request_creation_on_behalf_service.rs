use laravel::str::Uuid;

use super::super::{EmailLinkAuthorizationService, EmailLinkRequestCreationService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::LinkPurpose;
use crate::modules::identity::modules::authentication::modules::factor::FactorError;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Mailing a link to a person, for an actor. The sign-in method uses it to send its sign-in link, and the factor uses it to send
/// the link that proves a second factor.
pub struct EmailLinkRequestCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> EmailLinkRequestCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Mails the sign-in link to `user_id`. The caller has decided that the person may sign in this way.
    pub async fn send_sign_in_link(
        &self,
        user_id: Uuid,
        path_of: &(dyn Fn(&str) -> laravel::Result<String> + Sync),
    ) -> laravel::Result<()> {
        EmailLinkRequestCreationService::send(
            user_id,
            LinkPurpose::SignIn,
            "identity-authentication-factor-email-link-sign-in-subject",
            "identity-authentication-factor-email-link-sign-in-intro",
            path_of,
        )
        .await
    }

    /// Mails the link that proves it is them, to the actor's own address. Nothing is sent unless they set email links up.
    pub async fn send_second_factor_link(
        &self,
        path_of: &(dyn Fn(&str) -> laravel::Result<String> + Sync),
    ) -> Result<(), FactorError> {
        let user_id = self.person()?;
        EmailLinkRequestCreationService::send(
            user_id,
            LinkPurpose::SecondFactor,
            "identity-authentication-factor-email-link-confirm-subject",
            "identity-authentication-factor-email-link-confirm-intro",
            path_of,
        )
        .await?;
        Ok(())
    }

    fn person(&self) -> Result<Uuid, FactorError> {
        if let Some(refusal) =
            ActionCheck::first_refusal([EmailLinkAuthorizationService::may_use_any_email_link(self.actor)]).refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        self.actor.user_id().ok_or(FactorError::NotFound)
    }
}
