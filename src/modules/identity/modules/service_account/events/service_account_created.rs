use super::SERVICE_ACCOUNT_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

pub(in crate::modules::identity::modules::service_account) struct ServiceAccountCreated {
    pub id: String,
}

impl ActivityEvent for ServiceAccountCreated {
    const KEY: &'static str = "service_account.created";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(SERVICE_ACCOUNT_SUBJECT, &self.id)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.id.clone() }
    }

    fn description(&self) -> String {
        "A service account was created".to_owned()
    }
}
