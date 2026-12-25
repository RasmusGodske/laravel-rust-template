use laravel::container::Container;
use laravel::foundation::ServiceProvider;

use crate::modules::support::modules::runtime::modules::app_version::data::AppVersion;

/// Says which build starts, once, when the app boots.
pub struct AppVersionProviderService;

impl ServiceProvider for AppVersionProviderService {
    async fn boot(&self, _app: &Container) -> laravel::Result<()> {
        let current = AppVersion::current();
        crate::log_event!(
            info,
            "app_version.started",
            app_version = current.version,
            commit = current.commit
        );
        Ok(())
    }
}
