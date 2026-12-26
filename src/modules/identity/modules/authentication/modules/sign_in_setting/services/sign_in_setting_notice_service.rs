use std::collections::BTreeSet;
use std::sync::{Mutex, PoisonError};

use crate::modules::app_setting::{AppSetting, AppSettingSource};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::SignInSettings;

/// What the settings say in the log when something about them needs a person.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingNoticeService;

impl SignInSettingNoticeService {
    /// A key the setting lists that no registered method has (the method's module was deleted) is ignored, never a crash; it is said once for each set of keys,
    /// with the name of the variable, or of the saved setting, that lists it.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) fn say_once_which_methods_are_ignored(
        unknown: &[String],
        setting: &AppSetting,
    ) {
        static SAID: Mutex<BTreeSet<String>> = Mutex::new(BTreeSet::new());
        if unknown.is_empty() {
            return;
        }
        let methods = unknown.join(",");
        let new = SAID
            .lock()
            .unwrap_or_else(PoisonError::into_inner)
            .replace(methods.clone())
            .is_none();
        if new {
            let variable = if setting.source == AppSettingSource::Deployment {
                SignInSettings::METHODS_VARIABLE
            } else {
                "sign_in.methods (saved in Settings)"
            };
            crate::log_event!(
                warn,
                "sign_in_setting.unknown_method_ignored",
                methods = %methods,
                variable,
                "no method with that key is registered, so the key is ignored: remove it, or correct it if it is misspelt (a deleted method's module leaves its key behind)"
            );
        }
    }
}
