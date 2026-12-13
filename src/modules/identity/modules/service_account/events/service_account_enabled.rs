use super::SERVICE_ACCOUNT_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

pub(in crate::modules::identity::modules::service_account) struct ServiceAccountEnabled {
    pub id: String,
}

impl ActivityEvent for ServiceAccountEnabled {
    const KEY: &'static str = "service_account.enabled";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(SERVICE_ACCOUNT_SUBJECT, &self.id)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.id.clone() }
    }

    fn description(&self) -> String {
        "A service account was enabled".to_owned()
    }
}
