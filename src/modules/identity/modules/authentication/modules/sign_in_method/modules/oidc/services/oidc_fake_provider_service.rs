//! The fake OIDC provider for development and tests: it signs you in as a chosen user, with no outside service.
//! It exists only where the app does not run in production.

pub struct OidcFakeProviderService;

impl OidcFakeProviderService {
    pub const PROVIDER: &'static str = "dev";

    pub fn available() -> bool {
        !laravel::config().app.env.is_production()
    }
}
