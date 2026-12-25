use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on a setting can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum AppSettingRefusalReason {
    /// Authorization: only an admin sees or changes settings.
    NotAdmin,
}

impl RefusalReason for AppSettingRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotAdmin => "app_setting.not_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotAdmin => TranslationQueryService::text_now("app-setting-refusal-reason-only-an-admin", &[]),
        }
    }
}
