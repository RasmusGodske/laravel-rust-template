use crate::modules::support::modules::runtime::modules::action_check::{ActionCheckRefusal, RefusalReason};

/// Every way an action on passkeys can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PasskeyRefusalReason {
    /// Authorization: only a person has passkeys.
    PersonOnly,
}

impl PasskeyRefusalReason {
    pub fn refusal(self) -> ActionCheckRefusal {
        ActionCheckRefusal {
            reason_key: self.key().to_owned(),
            message: self.message(),
        }
    }
}

impl RefusalReason for PasskeyRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::PersonOnly => "passkey.person_only",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::PersonOnly => "Only a person has passkeys.".to_owned(),
        }
    }
}
