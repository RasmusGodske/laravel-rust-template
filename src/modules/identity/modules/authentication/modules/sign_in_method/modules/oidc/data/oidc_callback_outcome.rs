/// How a provider's callback ended.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcCallbackOutcome
{
    /// A session was started.
    SignedIn,
    /// The person refused at the provider.
    Denied,
    /// The provider's account is linked to nobody who can sign in.
    Refused,
}
