//! What other modules may use: the on-behalf services that set email codes up and use them, and the input.

pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodeInput;
pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::services::on_behalf::{EmailCodeSetupCreationOnBehalfService, EmailCodeVerifyQueryOnBehalfService};
