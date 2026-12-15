use super::{FACTOR_SUBJECT, FactorsResetPayload};
use crate::modules::activity::{ActivityEvent, SubjectRef};

/// A copy for showing in the activity log. The record code checks is the factor's own (`factor_changes`), never this.
pub(in crate::modules::identity::modules::authentication::modules::factor) struct FactorsReset {
    pub user_id: String,
    pub by_user_id: Option<String>,
    pub retired: usize,
}

impl ActivityEvent for FactorsReset {
    const KEY: &'static str = "factor.reset";
    type Payload = FactorsResetPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(FACTOR_SUBJECT, &self.user_id)
    }

    fn payload(&self) -> Self::Payload {
        FactorsResetPayload {
            user_id: self.user_id.clone(),
            by_user_id: self.by_user_id.clone(),
            retired: self.retired,
        }
    }

    fn description(&self) -> String {
        "A person's two-factor was reset".to_owned()
    }
}
