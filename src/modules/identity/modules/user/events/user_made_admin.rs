use super::USER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

pub(in crate::modules::identity::modules::user) struct UserMadeAdmin {
    pub id: String,
}

impl ActivityEvent for UserMadeAdmin {
    const KEY: &'static str = "user.made_admin";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(USER_SUBJECT, &self.id)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.id.clone() }
    }

    fn description(&self) -> String {
        "A user was made an admin".to_owned()
    }
}
