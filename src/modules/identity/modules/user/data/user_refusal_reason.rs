use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on a user can be refused: about the person acting, or about the user itself.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum UserRefusalReason {
    /// Authorization: only an admin does this.
    NotAdmin,
    /// Authorization: a person changes only their own profile.
    NotOwnProfile,
    /// Authorization: only the sign-in through an identity provider, by a visitor not yet signed in, applies the provider's word about the admin flag.
    NotProviderSignIn,
    /// A business rule: the project allows no invitations.
    InvitationsClosed,
    /// A business rule: the last active admin stays an admin and stays enabled, whoever asks.
    LastAdmin,
}

impl RefusalReason for UserRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotAdmin => "user.not_admin",
            Self::NotOwnProfile => "user.not_own_profile",
            Self::NotProviderSignIn => "user.not_provider_sign_in",
            Self::InvitationsClosed => "user.invitations_closed",
            Self::LastAdmin => "user.last_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotAdmin => {
                TranslationQueryService::text_now("identity-user-user-refusal-reason-only-an-admin-can-do", &[])
            }
            Self::NotOwnProfile => {
                TranslationQueryService::text_now("identity-user-user-refusal-reason-you-can-only-change-your", &[])
            }
            Self::NotProviderSignIn => TranslationQueryService::text_now(
                "identity-user-user-refusal-reason-only-a-sign-in-through-a-provider",
                &[],
            ),
            Self::InvitationsClosed => {
                TranslationQueryService::text_now("identity-user-user-refusal-reason-invitations-are-closed", &[])
            }
            Self::LastAdmin => {
                TranslationQueryService::text_now("identity-user-user-refusal-reason-the-last-admin-cannot-lose", &[])
            }
        }
    }
}
