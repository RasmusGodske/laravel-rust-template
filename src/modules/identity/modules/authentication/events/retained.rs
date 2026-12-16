use super::{AUTHENTICATION_SUBJECT, RetainedPayload};
use crate::modules::activity::{ActivityEvent, SubjectRef};
use crate::modules::identity::modules::authentication::jobs::RETENTION_JOB;

pub(in crate::modules::identity::modules::authentication) struct Retained {
    pub changed_count: u64,
}

impl ActivityEvent for Retained {
    const KEY: &'static str = "authentication.retention_ran";
    type Payload = RetainedPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(AUTHENTICATION_SUBJECT, RETENTION_JOB)
    }

    fn payload(&self) -> Self::Payload {
        RetainedPayload {
            changed_count: self.changed_count,
        }
    }

    fn description(&self) -> String {
        "Old IP addresses and browser info were blanked, and old records deleted".to_owned()
    }
}
