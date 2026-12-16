use crate::modules::support::modules::runtime::modules::action_check::{ActionCheckRefusal, RefusalReason};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on factors can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum FactorRefusalReason {
    /// Authorization: only a person has factors; a service account never does.
    PersonOnly,
    /// Authorization: a person manages their own; an admin may reset anyone's.
    OwnerOrAdminOnly,
    /// Authorization: only an admin resets someone else's.
    AdminOnly,
    /// The action asks for a recent verification and there is none.
    VerifyFirst,
    /// Too many wrong tries: wait.
    TooManyTries,
    /// Rule: it is the last way the person has to get in with the project's rule.
    LastFactor,
}

impl FactorRefusalReason {
    /// This reason as the refusal an error carries.
    pub fn refusal(self) -> ActionCheckRefusal {
        ActionCheckRefusal {
            reason_key: self.key().to_owned(),
            message: self.message(),
        }
    }
}

impl RefusalReason for FactorRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::PersonOnly => "factor.person_only",
            Self::OwnerOrAdminOnly => "factor.owner_or_admin_only",
            Self::AdminOnly => "factor.admin_only",
            Self::VerifyFirst => "factor.verify_first",
            Self::TooManyTries => "factor.too_many_tries",
            Self::LastFactor => "factor.last_factor",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::PersonOnly => TranslationQueryService::text_now(
                "identity-authentication-factor-factor-refusal-reason-only-a-person-has-factors",
                &[],
            ),
            Self::OwnerOrAdminOnly => TranslationQueryService::text_now(
                "identity-authentication-factor-factor-refusal-reason-only-the-owner-or-an",
                &[],
            ),
            Self::AdminOnly => TranslationQueryService::text_now(
                "identity-authentication-factor-factor-refusal-reason-only-an-admin-can-do",
                &[],
            ),
            Self::VerifyFirst => TranslationQueryService::text_now(
                "identity-authentication-factor-factor-refusal-reason-verify-it-s-you-first",
                &[],
            ),
            Self::TooManyTries => TranslationQueryService::text_now(
                "identity-authentication-factor-factor-refusal-reason-too-many-wrong-tries-wait",
                &[],
            ),
            Self::LastFactor => TranslationQueryService::text_now(
                "identity-authentication-factor-factor-refusal-reason-this-is-the-last-way",
                &[],
            ),
        }
    }
}
