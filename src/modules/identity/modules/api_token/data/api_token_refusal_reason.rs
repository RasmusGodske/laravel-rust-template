use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on an API token can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ApiTokenRefusalReason {
    /// Authorization: only a person signed in as a user has tokens of their own.
    UserOnly,
    /// Authorization: only an admin makes tokens for service accounts.
    NotAdmin,
    /// Authorization: only the owner or an admin revokes a token.
    NotOwnerOrAdmin,
}

impl RefusalReason for ApiTokenRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::UserOnly => "api_token.user_only",
            Self::NotAdmin => "api_token.not_admin",
            Self::NotOwnerOrAdmin => "api_token.not_owner_or_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::UserOnly => TranslationQueryService::text_now(
                "identity-api-token-api-token-refusal-reason-only-a-person-signed-in",
                &[],
            ),
            Self::NotAdmin => TranslationQueryService::text_now(
                "identity-api-token-api-token-refusal-reason-only-an-admin-can-make",
                &[],
            ),
            Self::NotOwnerOrAdmin => TranslationQueryService::text_now(
                "identity-api-token-api-token-refusal-reason-only-the-owner-of-a",
                &[],
            ),
        }
    }
}
