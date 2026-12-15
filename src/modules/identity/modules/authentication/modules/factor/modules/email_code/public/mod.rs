//! What other modules may use: the on-behalf services that set email codes up and use them, and the input.

pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodeInput;
pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::services::EmailCodeChallengeDeletionService;
pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::services::on_behalf::{EmailCodeSetupCreationOnBehalfService, EmailCodeVerifyUpdateOnBehalfService};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::role_handlers::web;
}
