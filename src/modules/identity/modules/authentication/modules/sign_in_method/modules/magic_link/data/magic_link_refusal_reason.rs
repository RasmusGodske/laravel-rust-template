use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action of this module can be refused: a project rule in config, whoever asks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) enum MagicLinkRefusalReason
{
    /// A config rule: the project did not switch the magic link method on (`AUTH_METHODS`).
    SignInDisabled,
}

impl RefusalReason for MagicLinkRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::SignInDisabled => "magic_link.sign_in_disabled",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::SignInDisabled => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-magic-link-magic-link-refusal-reason-signing-in-with-a-link",
                &[],
            ),
        }
    }
}
