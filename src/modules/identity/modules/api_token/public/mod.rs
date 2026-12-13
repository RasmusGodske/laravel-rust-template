//! What other modules may use: the on-behalf services, the data types, the authentication service, and the handlers the routes
//! tree mounts.

pub use crate::modules::identity::modules::api_token::data::{
    ApiTokenError, ApiTokenInput, ApiTokenRefusalReason, ApiTokenRow, ApiTokenServiceAccountInput, ApiTokenWithSecret,
};
pub use crate::modules::identity::modules::api_token::services::ApiTokenAuthenticationService;
pub use crate::modules::identity::modules::api_token::services::on_behalf::{
    ApiTokenCreationOnBehalfService, ApiTokenDeletionOnBehalfService, ApiTokenQueryOnBehalfService,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::api_token::role_handlers::web;
}
