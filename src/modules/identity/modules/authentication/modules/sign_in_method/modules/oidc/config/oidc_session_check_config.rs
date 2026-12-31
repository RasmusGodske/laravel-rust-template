use laravel::config::Section;

/// How the check of who a provider still lets in runs.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSessionCheckConfig
{
    /// How often, at most, a provider is asked whether a person who signed in through it may still sign in, in minutes; 0 turns it off. A person who is taken
    /// out of the company's sign-in loses the sessions they started through it within about this time, plus the schedule's ten minutes.
    #[env("OIDC_SESSION_CHECK_MINUTES", default = 30)]
    pub minutes: i64,

    /// How many people one run asks the provider about: a run that finds more leaves the rest, the longest ago asked first, for the next.
    #[env("OIDC_SESSION_CHECK_PEOPLE_PER_RUN", default = 50)]
    pub people_per_run: u64,
}
