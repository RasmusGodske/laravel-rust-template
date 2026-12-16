use super::USER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

/// The id the entries about the key rotation are filed under.
const PROTECTED_DATA: &str = "protected-data";

/// An administrator moved encrypted values to the current key. The entry names who; it holds no value.
pub(in crate::modules::identity::modules::user) struct ProtectedDataReencrypted;

impl ActivityEvent for ProtectedDataReencrypted {
    const KEY: &'static str = "user.protected_data_reencrypted";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(USER_SUBJECT, PROTECTED_DATA)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload {
            id: PROTECTED_DATA.to_owned(),
        }
    }

    fn description(&self) -> String {
        "Encrypted values were moved to the current key".to_owned()
    }
}
