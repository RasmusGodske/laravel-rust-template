use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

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
            Self::SignInDisabled => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-oidc-refusal-reason-signing-in-with-a-provider",
                &[],
            ),
            Self::FakeUnavailable => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-oidc-refusal-reason-the-fake-provider-does-not",
                &[],
            ),
        }
    }
}
