use crate::modules::support::modules::runtime::modules::action_check::{ActionCheckRefusal, RefusalReason};

/// Every way an action on a person's sessions, tokens and connected apps can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum AuthenticationRefusalReason {
    /// Authorization: only a person has sessions of their own.
    PersonOnly,
    /// Authorization: a session is revoked by its owner, or by someone who may manage actors.
    OwnerOrAdminOnly,
    /// Authorization: another module refused the revocation of a token or an app.
    NotAllowed,
}

impl AuthenticationRefusalReason {
    /// This reason as the refusal an error carries.
    pub fn refusal(self) -> ActionCheckRefusal {
        ActionCheckRefusal {
            reason_key: self.key().to_owned(),
            message: self.message(),
        }
    }
}

impl RefusalReason for AuthenticationRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::PersonOnly => "authentication.person_only",
            Self::OwnerOrAdminOnly => "authentication.owner_or_admin_only",
            Self::NotAllowed => "authentication.not_allowed",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::PersonOnly => "Only a person has sessions.".to_owned(),
            Self::OwnerOrAdminOnly => "Only the owner, or an admin, can revoke this.".to_owned(),
            Self::NotAllowed => "You may not do this.".to_owned(),
        }
    }
}
