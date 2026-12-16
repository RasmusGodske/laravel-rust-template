use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action of this module can be refused: a project rule in config, whoever asks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SignInMethodRefusalReason {
    /// A business rule from config: nobody may create their own account (`AUTH_SIGN_UP`).
    SignUpClosed,
    /// A business rule from config: no admin may create users (`AUTH_SIGN_UP`).
    InvitationsClosed,
}

impl RefusalReason for SignInMethodRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::SignUpClosed => "sign_in_method.sign_up_closed",
            Self::InvitationsClosed => "sign_in_method.invitations_closed",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::SignUpClosed => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-in-method-refusal-reason-sign-up-is-closed-here",
                &[],
            ),
            Self::InvitationsClosed => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-in-method-refusal-reason-creating-users-is-not-switched",
                &[],
            ),
        }
    }
}
