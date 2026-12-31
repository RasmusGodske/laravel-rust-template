use laravel::config::Section;

/// The sign-in numbers that stay configuration: how long a link lives, how long records are kept. Which methods are on and how people get an account are
/// the sign-in settings; the OpenID Connect providers are the oidc module's.
#[derive(Clone, Debug, Section)]
pub struct AuthenticationConfig {
    /// How long a magic or reset link lives, in minutes.
    #[env("AUTH_LINK_MINUTES", default = 15)]
    pub link_minutes: i64,

    /// How long IP addresses and browser info are kept in sessions and the sign-in log.
    #[env("AUTH_RETENTION_DAYS", default = 90)]
    pub retention_days: i64,

    /// How long the rows of the sign-in log, sign-in attempts, factor uses and changes, and spent links are kept, in days.
    #[env("AUTH_RECORD_DAYS", default = 365)]
    pub record_days: i64,
}
