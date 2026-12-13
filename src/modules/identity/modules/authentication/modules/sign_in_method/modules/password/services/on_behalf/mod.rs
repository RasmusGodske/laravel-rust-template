mod password_reset_creation_on_behalf_service;
mod password_reset_update_on_behalf_service;
mod password_verify_query_on_behalf_service;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) use password_reset_creation_on_behalf_service::PasswordResetCreationOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) use password_reset_update_on_behalf_service::PasswordResetUpdateOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) use password_verify_query_on_behalf_service::PasswordVerifyQueryOnBehalfService;
