use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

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
            Self::SignInDisabled => "Signing in with a link is not switched on here.".to_owned(),
        }
    }
}
