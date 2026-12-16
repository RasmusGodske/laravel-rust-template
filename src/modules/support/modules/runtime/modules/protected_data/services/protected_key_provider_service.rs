use laravel::container::Container;
use laravel::crypt::Encrypter;
use laravel::foundation::ServiceProvider;

/// The app does not start without a usable key: a missing or wrong `APP_KEY` (or `APP_PREVIOUS_KEYS`) is a deployment failure at
/// boot, not a night of values that cannot be read.
pub struct ProtectedKeyProviderService;

impl ServiceProvider for ProtectedKeyProviderService {
    async fn boot(&self, _app: &Container) -> laravel::Result<()> {
        // The command that makes the key must be able to run before there is one (`key:generate` is the framework's command; its name is the one fixed fact here).
        if std::env::args().nth(1).as_deref() == Some("key:generate") {
            return Ok(());
        }
        Encrypter::from_config(&laravel::config().app)
            .map(|_| ())
            .map_err(|error| laravel::abort_with(500, format!("the app has no usable key: {error}. Set a valid APP_KEY (and keep earlier ones in APP_PREVIOUS_KEYS); see docs/protected-data.md")))
    }
}
