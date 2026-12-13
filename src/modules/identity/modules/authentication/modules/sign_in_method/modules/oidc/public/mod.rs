//! What other modules may use: the fake provider's availability, linking and forgetting a user, and the handlers the routes
//! tree mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcFakeChoice;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcFakeProviderService, OidcSignInCreationService, OidcSignInDeletionService, OidcSignInQueryService,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web;
}
