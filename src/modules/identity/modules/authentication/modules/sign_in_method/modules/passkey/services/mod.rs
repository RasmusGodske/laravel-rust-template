pub mod on_behalf;
mod passkey_authorization_service;
mod passkey_setting_method_service;
mod passkey_sign_in_creation_service;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) use passkey_authorization_service::PasskeyAuthorizationService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) use passkey_sign_in_creation_service::PasskeySignInCreationService;
