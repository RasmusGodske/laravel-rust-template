use laravel::config::Section;

/// The tracker's key, and which environment the app says it is. Without the key nothing is sent.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::support::modules::runtime::modules::error_tracking) struct ErrorTrackingConfig {
    /// The tracker's DSN (`https://<key>@<host>/<project id>`). Unset: errors are logged and not sent.
    #[env("SENTRY_DSN")]
    pub dsn: Option<String>,

    /// Where a watched scheduled job checks in at the end of each run (`<url>/<job key>`). Unset: no check-ins are sent.
    #[env("MONITOR_CHECK_IN_URL")]
    pub check_in_url: Option<String>,

    #[env("APP_ENV", default = "production")]
    pub environment: String,
}
