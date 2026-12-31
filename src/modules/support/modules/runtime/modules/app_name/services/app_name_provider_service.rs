use laravel::container::Container;
use laravel::foundation::ServiceProvider;

/// Says, once, when the app boots in production without `APP_NAME`: the name the framework gives in its place ("Laravel") is what pages, emails and the names of
/// passkeys and authenticator entries would say.
pub struct AppNameProviderService;

impl AppNameProviderService {
    /// Whether the app should warn: the name is the framework's default (or empty), and it runs in production.
    #[must_use]
    pub fn should_warn(name: &str, is_production: bool) -> bool {
        is_production && (name.trim().is_empty() || name == "Laravel")
    }
}

impl ServiceProvider for AppNameProviderService {
    async fn boot(&self, _app: &Container) -> laravel::Result<()> {
        let config = laravel::config();
        if Self::should_warn(&config.app.name, config.app.env.is_production()) {
            crate::log_event!(
                warn,
                "app_name.not_set",
                "APP_NAME is not set, so pages, emails and the names of passkeys and authenticator entries call this service \"Laravel\": set APP_NAME to the service's own name"
            );
        }
        Ok(())
    }
}
