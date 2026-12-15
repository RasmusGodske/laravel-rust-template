use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

/// Every way an action of this module can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) enum EmailCodeRefusalReason {
    /// Authorization: only a person uses email codes.
    PersonOnly,
}


impl RefusalReason for EmailCodeRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::PersonOnly => "email_code.person_only",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::PersonOnly => "Only a person uses email codes.".to_owned(),
        }
    }
}
