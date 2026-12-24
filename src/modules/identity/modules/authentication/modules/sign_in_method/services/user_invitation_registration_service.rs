use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::RegistrationOutcome;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::on_behalf::RegistrationCreationOnBehalfService;
use crate::modules::identity::modules::user::{UserInvitationFuture, UserInvitationHook, UserNewInput};

/// Lets the user module create a user through the sign-in methods when the project allows it.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) struct UserInvitationRegistrationService;

impl UserInvitationRegistrationService {
    fn open(actor: &Actor) -> UserInvitationFuture<'_> {
        Box::pin(async move {
            Ok(RegistrationCreationOnBehalfService::new(actor)
                .invite_any_check()
                .await?
                .is_allowed())
        })
    }

    fn invite<'a>(actor: &'a Actor, input: UserNewInput) -> UserInvitationFuture<'a> {
        Box::pin(async move {
            Ok(matches!(
                RegistrationCreationOnBehalfService::new(actor).invite(input).await?,
                RegistrationOutcome::Created(_)
            ))
        })
    }
}

inventory::submit! {
    UserInvitationHook { open: UserInvitationRegistrationService::open, invite: UserInvitationRegistrationService::invite }
}
