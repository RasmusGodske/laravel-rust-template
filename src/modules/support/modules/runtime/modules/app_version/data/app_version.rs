use serde::Serialize;

/// Which build is running: compiled in by `build.rs` from `APP_VERSION` and `APP_COMMIT`, which the release pipeline sets.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
pub struct AppVersion {
    pub version: &'static str,
    pub commit: &'static str,
}

impl AppVersion {
    pub const fn current() -> Self {
        Self {
            version: env!("APP_VERSION"),
            commit: env!("APP_COMMIT"),
        }
    }

    /// Whether a service name is the one the framework gives when `APP_NAME` is not set: pages, emails and the names of passkeys and authenticator entries would then
    /// say "Laravel".
    #[must_use]
    pub fn is_the_unset_app_name(name: &str) -> bool {
        name.trim().is_empty() || name == "Laravel"
    }
}
