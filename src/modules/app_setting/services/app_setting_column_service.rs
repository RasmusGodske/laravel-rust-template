use crate::modules::app_setting::services::{AppSettingQueryService, AppSettingUpdateService};
use crate::modules::support::modules::runtime::modules::protected_data::{ProtectedColumn, ProtectedColumnFuture};

/// The saved secrets as a column that can be moved to a new key. It registers itself, so `protected_data` knows nothing of settings.
pub(in crate::modules::app_setting) struct AppSettingColumnService;

impl AppSettingColumnService {
    fn count_on_previous_key() -> ProtectedColumnFuture<u64> {
        Box::pin(AppSettingQueryService::count_on_previous_key())
    }

    fn reencrypt_from(after: Option<String>, limit: usize) -> ProtectedColumnFuture<Option<String>> {
        Box::pin(AppSettingUpdateService::reencrypt_from(after, limit))
    }
}

inventory::submit! {
    ProtectedColumn {
        name: "app_settings.secret_value_encrypted",
        count_on_previous_key: AppSettingColumnService::count_on_previous_key,
        reencrypt_from: AppSettingColumnService::reencrypt_from,
    }
}
