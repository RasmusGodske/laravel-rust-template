//! What other modules may use: the on-behalf services that set up and check an authenticator code, the setup data, and the
//! handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::data::{AuthenticatorCodeInput, AuthenticatorCodeSetup};
pub use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::services::AuthenticatorSecretDeletionService;
pub use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::services::on_behalf::{
    AuthenticatorCodeSetupCreationOnBehalfService, AuthenticatorCodeVerifyUpdateOnBehalfService,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::role_handlers::web;
}
