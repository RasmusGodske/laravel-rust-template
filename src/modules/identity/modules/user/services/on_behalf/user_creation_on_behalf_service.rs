use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::{
    UserError, UserIdentity, UserInvitationHook, UserNewInput, UserRefusalReason,
};
use crate::modules::identity::modules::user::services::{UserAuthorizationService, UserCreationService};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Creating a user for an actor: it asks the authorization service, then calls the creation service.
pub struct UserCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> UserCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor invite a user right now: an admin, when the project allows invitations. A page shows the invite form by
    /// it.
    pub async fn invite_any_check(&self) -> ActionCheck {
        let mut invitations_open = false;
        for hook in inventory::iter::<UserInvitationHook> {
            // A hook that cannot say is closed.
            if (hook.open)(self.actor).await.unwrap_or(false) {
                invitations_open = true;
                break;
            }
        }
        ActionCheck::first_refusal([
            UserAuthorizationService::may_invite_any_user(self.actor).await,
            if invitations_open {
                ActionCheck::allowed()
            } else {
                ActionCheck::refused(UserRefusalReason::InvitationsClosed)
            },
        ])
    }

    /// An admin invites a user, when the project's config allows invitations. Who may create users is the authorization
    /// service's call; whether the project allows invitations is registration's.
    pub async fn invite(&self, input: UserNewInput) -> Result<(), UserError> {
        if let Some(refusal) = UserAuthorizationService::may_invite_any_user(self.actor).await.refusal {
            return Err(UserError::Refused(refusal));
        }
        let Some(hook) = inventory::iter::<UserInvitationHook>.into_iter().next() else {
            return Err(UserError::Rejected);
        };
        if (hook.invite)(self.actor, input).await? {
            Ok(())
        } else {
            Err(UserError::Rejected)
        }
    }

    /// Creates a user for someone who is signing up, or whom an admin invites (registration calls this; whether sign-up is
    /// open is registration's rule). Only an admin, or the system for the first admin, can make the new user an admin.
    pub async fn register(&self, mut input: UserNewInput) -> laravel::Result<UserIdentity> {
        input.make_admin = input.make_admin
            && UserAuthorizationService::may_grant_admin_any_user(self.actor)
                .await
                .is_allowed();
        let user = UserCreationService::create(self.actor, input).await?;
        Ok(UserIdentity::from_model(&user))
    }

    /// The first admin, from the command line, the seed or a test, so an invite-only app can start. Whoever runs those is the
    /// operator, not a person the app knows, so there is no person rule to ask; it is not reachable from a handler or a tool.
    pub async fn register_first_admin(&self, mut input: UserNewInput) -> laravel::Result<UserIdentity> {
        input.make_admin = true;
        let user = UserCreationService::create(self.actor, input).await?;
        Ok(UserIdentity::from_model(&user))
    }
}
