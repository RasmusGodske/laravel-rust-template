use super::APP_SETTING_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

/// A setting was changed by an administrator: the entry holds the name of the setting and never its value, a secret least of all.
pub(in crate::modules::app_setting) struct AppSettingChanged {
    pub name: String,
}

impl ActivityEvent for AppSettingChanged {
    const KEY: &'static str = "app_setting.changed";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(APP_SETTING_SUBJECT, &self.name)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.name.clone() }
    }

    fn description(&self) -> String {
        "A setting was changed".to_owned()
    }
}
