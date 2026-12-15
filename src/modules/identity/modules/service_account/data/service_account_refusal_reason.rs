use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on a service account can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ServiceAccountRefusalReason {
    /// Authorization: only an admin manages service accounts.
    NotAdmin,
}

impl RefusalReason for ServiceAccountRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotAdmin => "service_account.not_admin",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotAdmin => TranslationQueryService::text_now(
                "identity-service-account-service-account-refusal-reason-only-an-admin-can-manage",
                &[],
            ),
        }
    }
}
