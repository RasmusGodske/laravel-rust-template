use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

/// Every way an action of this module can be refused: a project rule in config, whoever asks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcRefusalReason
{
    /// A config rule: the project did not switch the OIDC method on (`AUTH_METHODS`).
    SignInDisabled,
    /// An environment rule: the fake provider exists only where the app does not run in production.
    FakeUnavailable,
}

impl RefusalReason for OidcRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::SignInDisabled => "oidc.sign_in_disabled",
            Self::FakeUnavailable => "oidc.fake_unavailable",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::SignInDisabled => "Signing in with a provider is not switched on here.".to_owned(),
            Self::FakeUnavailable => "The fake provider does not exist here.".to_owned(),
        }
    }
}
