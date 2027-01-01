/// Who the provider says someone is, read from its ID token (and its user-info endpoint when the groups are not in the token).
#[derive(Clone, Debug)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProfile {
    /// The provider's id for the person, which never changes: what the account is linked by.
    pub subject: String,
    pub name: Option<String>,
    pub email: Option<String>,
    pub email_verified: bool,
    pub groups: Vec<String>,
    /// The refresh token, when the provider gave one (it does when it was asked for `offline_access` and allows it).
    pub refresh_token: Option<super::OidcRefreshTokenValue>,
    /// The person who started this as a connection of the provider to their own account, when it was (and not a sign-in).
    pub connecting_user_id: Option<String>,
}
