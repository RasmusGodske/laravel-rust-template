use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

/// Every way an action on a user can be refused: about the person acting, or about the user itself.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum UserRefusalReason {
    /// Authorization: only an admin does this.
    NotAdmin,
    /// Authorization: a person changes only their own profile.
    NotOwnProfile,
    /// A business rule: the project allows no invitations.
    InvitationsClosed,
    /// A business rule: the last active admin stays an admin and stays enabled, whoever asks.
    LastAdmin,
}

impl RefusalReason for UserRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotAdmin => "user.not_admin",
            Self::NotOwnProfile => "user.not_own_profile",
            Self::InvitationsClosed => "user.invitations_closed",
            Self::LastAdmin => "user.last_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotAdmin => "Only an admin can do this.".to_owned(),
            Self::NotOwnProfile => "You can only change your own profile.".to_owned(),
            Self::InvitationsClosed => "Invitations are closed.".to_owned(),
            Self::LastAdmin => "The last admin cannot lose admin rights, be disabled or be erased.".to_owned(),
        }
    }
}
