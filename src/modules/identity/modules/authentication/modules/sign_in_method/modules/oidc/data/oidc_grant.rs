use std::fmt;

/// What the provider gave besides who the person is: the refresh token, with which it can be asked later whether the person may still sign in. It is a
/// secret, so it is never printed.
#[derive(Clone)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcGrant {
    pub refresh_token: String,
}

impl fmt::Debug for OidcGrant {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("OidcGrant").field("refresh_token", &"…").finish()
    }
}
