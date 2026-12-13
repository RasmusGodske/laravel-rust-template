use serde::Serialize;
use ts_rs::TS;

use super::{ActionCheckRefusal, RefusalReason};

/// The answer to "may they" and "can it": allowed (no refusal), or refused with a reason.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, TS)]
pub struct ActionCheck {
    pub refusal: Option<ActionCheckRefusal>,
}

impl ActionCheck {
    pub fn allowed() -> Self {
        Self { refusal: None }
    }

    pub fn refused(reason: impl RefusalReason) -> Self {
        Self {
            refusal: Some(ActionCheckRefusal {
                reason_key: reason.key().to_owned(),
                message: reason.message(),
            }),
        }
    }

    pub fn is_allowed(&self) -> bool {
        self.refusal.is_none()
    }

    /// The first refusal of several checks, or allowed.
    pub fn first_refusal(checks: impl IntoIterator<Item = Self>) -> Self {
        checks
            .into_iter()
            .find(|check| !check.is_allowed())
            .unwrap_or_else(Self::allowed)
    }
}
