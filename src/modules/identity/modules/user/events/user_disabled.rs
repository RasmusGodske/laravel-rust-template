use super::USER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

pub(in crate::modules::identity::modules::user) struct UserDisabled {
    pub id: String,
}

impl ActivityEvent for UserDisabled {
    const KEY: &'static str = "user.disabled";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(USER_SUBJECT, &self.id)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.id.clone() }
    }

    fn description(&self) -> String {
        "A user was disabled".to_owned()
    }
}
