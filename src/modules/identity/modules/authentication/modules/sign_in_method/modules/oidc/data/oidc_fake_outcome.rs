/// How "sign in as" ended.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcFakeOutcome {
    SignedIn {
        to: String,
    },
    /// Nobody has the email.
    UnknownUser,
    /// The user exists but cannot sign in.
    Refused,
}
