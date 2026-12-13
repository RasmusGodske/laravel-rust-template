use crate::modules::support::modules::runtime::modules::app_version::data::AppVersion;

/// The answer of the version endpoint. Nothing in it depends on who asks, so it takes no actor.
pub(in crate::modules::support::modules::runtime::modules::app_version) struct AppVersionDataView;

impl AppVersionDataView {
    pub(in crate::modules::support::modules::runtime::modules::app_version) fn new() -> Self {
        Self
    }

    pub(in crate::modules::support::modules::runtime::modules::app_version) fn view(&self) -> AppVersion {
        AppVersion::current()
    }
}

impl Default for AppVersionDataView {
    fn default() -> Self {
        Self::new()
    }
}
