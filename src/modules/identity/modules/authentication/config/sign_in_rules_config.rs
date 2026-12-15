use laravel::config::Section;

/// The settings behind the project's sign-in rules ([`SignInRules`](super::SignInRules)): who must use a second factor, how long a session lasts, how fresh a
/// verification must be for which action. The template only reads them, at two points: the second-factor step ("does this
/// person need me?") and the step-up check ("verified within N minutes?"). A project changes the settings, or the two
/// functions below when a setting is not enough.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::identity::modules::authentication) struct SignInRulesConfig {
    /// Who must prove a second factor: `off`, `admins` or `everyone`.
    #[env("AUTH_SECOND_FACTOR", default = "off")]
    pub(super) second_factor: String,

    /// How long a session lasts, in days, counted from signing in. A session records that two factors were proven, so there is
    /// no "remember this device" beyond it.
    #[env("AUTH_SESSION_DAYS", default = 30)]
    pub session_days: i64,

    /// How fresh a verification must be for a sensitive action, in minutes.
    #[env("AUTH_STEP_UP_MINUTES", default = 10)]
    pub(super) step_up_minutes: i64,
}
