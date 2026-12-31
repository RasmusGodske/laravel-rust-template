use super::OidcRefreshTokenValue;

/// What a provider said when asked, with the token it gave at sign-in, whether the person may still sign in.
#[derive(Debug)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcRefreshOutcome
{
    /// The provider still lets the person in; it may have given a new token to keep in place of the old one.
    StillLetIn { new_token: Option<OidcRefreshTokenValue> },
    /// The provider refused the token: the person is no longer let in (taken out of the group, disabled, the grant revoked).
    Ended,
    /// No answer that says either way (the provider could not be reached, answered with an error of its own): the person is left as they are and it is asked again.
    Unknown,
}
