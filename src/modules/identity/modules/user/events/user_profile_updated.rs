use super::USER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

pub(in crate::modules::identity::modules::user) struct UserProfileUpdated {
    pub id: String,
}

impl ActivityEvent for UserProfileUpdated {
    const KEY: &'static str = "user.profile_updated";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(USER_SUBJECT, &self.id)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.id.clone() }
    }

    fn description(&self) -> String {
        "A user changed their own profile".to_owned()
    }
}
