use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

/// Every way an action on a car can be refused: about the person acting, or about the car itself.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum CarRefusalReason {
    /// Authorization: only an admin removes cars.
    AdminOnly,
    /// A business rule: a car from before 1900 is protected, whoever asks.
    Protected,
}

impl RefusalReason for CarRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::AdminOnly => "car.admin_only",
            Self::Protected => "car.protected",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::AdminOnly => "Only an admin can remove cars.".to_owned(),
            Self::Protected => "Cars from before 1900 are protected and cannot be removed.".to_owned(),
        }
    }
}
