//! What other modules may use: the on-behalf services, the types the browser sends, and the handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::data::{
    PasskeyAssertion, PasskeyAssertionResponse, PasskeyAttestation, PasskeyRefusalReason, PasskeyRegistrationResponse,
    PasskeySetupInput, PasskeySetupOptionsInput,
};
pub use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::services::PasskeyDeletionService;
pub use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::services::on_behalf::{
    PasskeySetupCreationOnBehalfService, PasskeySignInUpdateOnBehalfService, PasskeyVerifyUpdateOnBehalfService,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::role_handlers::web;
}
