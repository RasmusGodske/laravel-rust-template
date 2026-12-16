use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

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
            Self::AdminOnly => {
                TranslationQueryService::text_now("car-car-refusal-reason-only-an-admin-can-remove", &[])
            }
            Self::Protected => {
                TranslationQueryService::text_now("car-car-refusal-reason-cars-from-before-1900-are", &[])
            }
        }
    }
}
