//! What other modules may use: the on-behalf services, data views and the services sign-in methods and tests build on, the
//! data and view types, and the handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::config::{AuthenticationConfig, SignInRules};
pub use crate::modules::identity::modules::authentication::data::{
    AuthenticationError, AuthenticationLinkQuery, AuthenticationRefusalReason, AuthenticationSecurityLimits,
    AuthenticationSecurityLink, AuthenticationSecurityMethod, AuthenticationSessionRow, AuthenticationSignInMethodKind,
    AuthenticationTokenInput, CurrentSession, LinkPurpose, RevocationError, SignInAttemptInfo, SignInNext,
    SignInStepFuture, SignInStepRegistration, StepUpAction, Visitor,
};
pub use crate::modules::identity::modules::authentication::data_views::AuthenticationSecurityDataView;
pub use crate::modules::identity::modules::authentication::events::RetainedPayload;
pub use crate::modules::identity::modules::authentication::jobs::{RetentionJob, RetentionRun};
pub use crate::modules::identity::modules::authentication::middleware::{
    require_signed_in, require_signed_in_on_mobile, resolve_bearer_actor,
};
#[cfg(feature = "dev-tools")]
pub use crate::modules::identity::modules::authentication::services::on_behalf::AuthenticationRetentionUpdateOnBehalfService;
pub use crate::modules::identity::modules::authentication::services::on_behalf::UserSessionUpdateOnBehalfService;
pub use crate::modules::identity::modules::authentication::services::{
    BearerActorResolutionService, CurrentActorQueryService, CurrentSessionQueryService, LinkTokenConsumeUpdateService,
    LinkTokenCreationService, LinkTokenUsabilityQueryService, SignInAttemptQueryService, SignInDoorService,
    SignInStepCompletionService, UserSessionQueryService, UserSessionUpdateService,
};
pub use crate::modules::identity::modules::authentication::views::AuthenticationSecurityViewData;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::role_handlers::web;
}
