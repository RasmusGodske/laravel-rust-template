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
        let name = laravel::config().app.name.clone();
        if laravel::config().app.env.is_production() && AppVersion::is_the_unset_app_name(&name) {
            crate::log_event!(
                warn,
                "app_version.app_name_not_set",
                "APP_NAME is not set, so pages, emails and the names of passkeys and authenticator entries call this service \"Laravel\": set APP_NAME to the service's own name"
            );
        }
        Ok(())
    }
}
