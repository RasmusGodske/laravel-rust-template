/// Where a setting's value comes from, in the order they win.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum AppSettingSource {
    /// The deployment's environment: it cannot be changed from a page.
    Deployment,
    /// What an administrator saved.
    Saved,
    /// Nobody said: the default.
    Default,
}

impl AppSettingSource {
    #[must_use]
    pub const fn name(self) -> &'static str {
        match self {
            Self::Deployment => "deployment",
            Self::Saved => "saved",
            Self::Default => "default",
        }
    }
}
