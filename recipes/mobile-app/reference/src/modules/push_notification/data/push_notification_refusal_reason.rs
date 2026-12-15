use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

/// Every way a send can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PushNotificationRefusalReason {
    /// Authorization: a person sends to themselves, an admin to anyone.
    NotYouOrAdmin,
}

impl RefusalReason for PushNotificationRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotYouOrAdmin => "push.not_you_or_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotYouOrAdmin => "You can send a push to your own phones; an admin can send to anyone's.".to_owned(),
        }
    }
}
