use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action of this module can be refused: a project rule in config, whoever asks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) enum PasskeyRefusalReason
{
    /// A config rule: the project did not switch the passkey method on (`AUTH_METHODS`).
    SignInDisabled,
}

impl RefusalReason for PasskeyRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::SignInDisabled => "passkey_sign_in.sign_in_disabled",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::SignInDisabled => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-passkey-passkey-refusal-reason-signing-in-with-a-passkey",
                &[],
            ),
        }
    }
}
