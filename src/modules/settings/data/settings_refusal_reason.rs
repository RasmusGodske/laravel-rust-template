use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way the settings page can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SettingsRefusalReason {
    /// Authorization: only an admin opens the settings.
    NotAdmin,
}

impl RefusalReason for SettingsRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotAdmin => "settings.not_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotAdmin => TranslationQueryService::text_now("settings-settings-refusal-reason-only-an-admin", &[]),
        }
    }
}
