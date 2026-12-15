use laravel::config::Section;

/// How people sign in and how users come to exist. All of it is configuration: switching is never a code change.
#[derive(Clone, Debug, Section)]
pub struct AuthenticationConfig {
    /// The sign-in methods that are switched on: `password`, `magic_link`, `oidc`, `passkey`.
    #[env("AUTH_METHODS", default = "password,magic_link")]
    methods: String,

    /// How users come to exist: `invite_only` (an admin creates them), `open` (anyone signs up) or `both`.
    #[env("AUTH_SIGN_UP", default = "invite_only")]
    pub sign_up: String,

    /// How long a magic or reset link lives, in minutes.
    #[env("AUTH_LINK_MINUTES", default = 15)]
    pub link_minutes: i64,

    /// How long IP addresses and browser info are kept in sessions and the sign-in log.
    #[env("AUTH_RETENTION_DAYS", default = 90)]
    pub retention_days: i64,

    /// How long the rows of the sign-in log, sign-in attempts, factor uses and changes, and spent links are kept, in days.
    #[env("AUTH_RECORD_DAYS", default = 365)]
    pub record_days: i64,

    /// The OIDC providers offered on the sign-in page, by the names the framework knows them by.
    #[env("OIDC_PROVIDERS", default = "")]
    oidc_providers: String,
}

impl AuthenticationConfig {
    pub fn method_enabled(&self, method: &str) -> bool {
        Self::list(&self.methods).iter().any(|enabled| enabled == method)
    }

    pub fn oidc_providers(&self) -> Vec<String> {
        Self::list(&self.oidc_providers)
    }

    fn list(value: &str) -> Vec<String> {
        value
            .split(',')
            .map(str::trim)
            .filter(|item| !item.is_empty())
            .map(str::to_owned)
            .collect()
    }

    /// Whether anyone may create their own account.
    pub fn open_sign_up(&self) -> bool {
        matches!(self.sign_up.as_str(), "open" | "both")
    }

    /// Whether an admin may create users.
    pub fn invitations(&self) -> bool {
        matches!(self.sign_up.as_str(), "invite_only" | "both")
    }
}
