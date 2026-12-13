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
}
