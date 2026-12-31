//! What other modules may use: the providers (the sign-in page's buttons, what the deployment sets read at start), the fake provider's availability, linking
//! and forgetting a user, and the handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcCallbackQuery, OidcFakeChoice, OidcSessionCheckRun, OidcGoStraightInput, OidcProviderButton, OidcProviderInput, OidcProviderRecordError, OidcProviderRow,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::{
    OidcProviderCreationOnBehalfService, OidcProviderDeletionOnBehalfService, OidcProviderQueryOnBehalfService,
    OidcProviderUpdateOnBehalfService,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::jobs::OidcSessionCheckJob;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcSessionCheckService;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcEnvironmentProviderService, OidcFakeProviderService, OidcSignInCreationService,
    OidcSignInDeletionService, OidcSignInQueryService,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web;
}
