use std::fmt;

/// The refresh token the provider gave besides who the person is, with which it can be asked later whether the person may still sign in. It is a
/// secret, so it is never printed.
#[derive(Clone)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenValue
{
    pub value: String,
}

impl fmt::Debug for OidcRefreshTokenValue {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("OidcRefreshTokenValue").field("value", &"…").finish()
    }
}
