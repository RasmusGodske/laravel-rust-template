/// How a provider's callback ended.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcCallbackOutcome
{
    /// A session was started, or a step is waiting: the person goes to `to`.
    SignedIn { to: String },
    /// The person refused at the provider.
    Denied,
    /// The provider's account is linked to nobody who can sign in.
    Refused,
}
