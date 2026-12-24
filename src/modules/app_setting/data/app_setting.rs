use std::fmt;

use super::AppSettingSource;

/// A setting as it is now: its value in force and where that comes from. This is the system's own read; the value of a secret is in it, so it is
/// never printed.
#[derive(Clone)]
pub struct AppSetting {
    pub name: &'static str,
    pub value: String,
    pub source: AppSettingSource,
    pub secret: bool,
}

impl fmt::Debug for AppSetting {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("AppSetting")
            .field("name", &self.name)
            .field("value", if self.secret { &"…" } else { &self.value })
            .field("source", &self.source)
            .finish()
    }
}

impl AppSetting {
    /// The value as a list: the parts between commas, without the empty ones.
    #[must_use]
    pub fn list(&self) -> Vec<String> {
        self.value
            .split(',')
            .map(str::trim)
            .filter(|part| !part.is_empty())
            .map(str::to_owned)
            .collect()
    }

    /// The value as an on/off switch: `true`.
    #[must_use]
    pub fn is_on(&self) -> bool {
        self.value == "true"
    }
}
