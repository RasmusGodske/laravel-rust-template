use laravel::config::Section;

/// The app's identity for the stores' link verification: which app may open this site's links. Nothing is served until it is set.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::web_shell::modules::mobile) struct AppLinkConfig {
    /// The Android application id.
    #[env("APP_LINK_ANDROID_PACKAGE", default = "")]
    pub(in crate::modules::web_shell::modules::mobile) android_package: String,

    /// The SHA-256 fingerprints of the Android signing certificates, separated by commas (the upload key and the Play app signing key).
    #[env("APP_LINK_ANDROID_SHA256_FINGERPRINTS", default = "")]
    android_fingerprints: String,

    /// The Apple developer team id.
    #[env("APPLE_TEAM_ID", default = "")]
    pub(in crate::modules::web_shell::modules::mobile) apple_team_id: String,

    /// The iOS bundle id.
    #[env("APP_LINK_IOS_BUNDLE_ID", default = "")]
    pub(in crate::modules::web_shell::modules::mobile) ios_bundle_id: String,
}

impl AppLinkConfig {
    pub(in crate::modules::web_shell::modules::mobile) fn android_fingerprints(&self) -> Vec<String> {
        self.android_fingerprints
            .split(',')
            .map(str::trim)
            .filter(|item| !item.is_empty())
            .map(str::to_owned)
            .collect()
    }
}
