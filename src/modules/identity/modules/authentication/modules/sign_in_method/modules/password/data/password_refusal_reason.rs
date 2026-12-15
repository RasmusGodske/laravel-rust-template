use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action of this module can be refused: a project rule in config, whoever asks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) enum PasswordRefusalReason
{
    /// A config rule: the project did not switch the password method on (`AUTH_METHODS`).
    SignInDisabled,
}

impl RefusalReason for PasswordRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::SignInDisabled => "password.sign_in_disabled",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::SignInDisabled => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-password-password-refusal-reason-signing-in-with-a-password",
                &[],
            ),
        }
    }
}
