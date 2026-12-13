//! A test never reaches the real network.
//!
//! The framework's HTTP fake can only be installed inside a running application and lives as long as
//! its handle, so a provider installs it when the application boots and keeps it for the application's life.
//! Without it the framework client would make the real call. A test that fakes the host it calls still can.

use laravel::container::{Container, Registrar};
use laravel::foundation::ServiceProvider;

pub struct NoRealNetworkService;

pub fn provider() -> NoRealNetworkService {
    NoRealNetworkService
}

impl ServiceProvider for NoRealNetworkService {
    fn register(&self, _app: &mut Registrar) {}

    async fn boot(&self, _app: &Container) -> laravel::Result<()> {
        std::mem::forget(laravel::http::client::fake().prevent_stray_requests());
        Ok(())
    }
}
