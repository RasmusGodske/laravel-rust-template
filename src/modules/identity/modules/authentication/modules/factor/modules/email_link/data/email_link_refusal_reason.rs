use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action of this module can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_link) enum EmailLinkRefusalReason
{
    /// Authorization: only a person uses email links.
    PersonOnly,
}

impl RefusalReason for EmailLinkRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::PersonOnly => "email_link.person_only",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::PersonOnly => TranslationQueryService::text_now(
                "identity-authentication-factor-email-link-email-link-refusal-reason-only-a-person-uses-email",
                &[],
            ),
        }
    }
}
