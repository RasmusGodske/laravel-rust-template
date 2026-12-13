use serde::Serialize;
use serde::de::DeserializeOwned;

use super::SubjectRef;

/// Something worth tracing. A module declares its events in its own `events/`.
///
/// The payload holds ids and field names, never a name or an email. The description is written once, when
/// the entry is made, and must hold none either.
pub trait ActivityEvent {
    /// The stable key, such as `car.created`. Declared once in the whole app.
    const KEY: &'static str;
    type Payload: Serialize + DeserializeOwned;

    fn subject(&self) -> SubjectRef;
    fn related(&self) -> Vec<SubjectRef> {
        Vec::new()
    }
    fn payload(&self) -> Self::Payload;
    fn description(&self) -> String;
}
