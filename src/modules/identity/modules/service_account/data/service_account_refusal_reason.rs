use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

/// Every way an action on a service account can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ServiceAccountRefusalReason {
    /// Authorization: only an admin manages service accounts.
    NotAdmin,
}

impl RefusalReason for ServiceAccountRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotAdmin => "service_account.not_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotAdmin => "Only an admin can manage service accounts.".to_owned(),
        }
    }
}
