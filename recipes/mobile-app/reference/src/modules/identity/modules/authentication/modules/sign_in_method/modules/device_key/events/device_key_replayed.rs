use super::DEVICE_KEY_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) struct DeviceKeyReplayed
{
    pub id: String,
}

impl ActivityEvent for DeviceKeyReplayed {
    const KEY: &'static str = "device_key.replayed";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(DEVICE_KEY_SUBJECT, &self.id)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.id.clone() }
    }

    fn description(&self) -> String {
        "A replaced sign-in key was used again; the phone was signed out for good".to_owned()
    }
}
