use std::future::Future;
use std::pin::Pin;

use super::UserNewInput;
use crate::modules::identity::modules::actor::Actor;

/// What an invitation answers: whether the user was created.
pub type UserInvitationFuture<'a> = Pin<Box<dyn Future<Output = laravel::Result<bool>> + Send + 'a>>;

/// How a user is invited: the sign-in side owns it (it decides whether invitations are open and how the person gets in), and
/// registers this hook, so the user module does not know it.
pub struct UserInvitationHook {
    /// Whether this actor could invite someone right now.
    pub open: for<'a> fn(&'a Actor) -> UserInvitationFuture<'a>,
    /// Invites; true when the user was created, false when refused.
    pub invite: for<'a> fn(&'a Actor, UserNewInput) -> UserInvitationFuture<'a>,
}

inventory::collect!(UserInvitationHook);
