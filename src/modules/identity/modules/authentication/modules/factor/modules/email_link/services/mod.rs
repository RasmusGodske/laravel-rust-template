mod email_link_authorization_service;
mod email_link_request_creation_service;
pub mod on_behalf;

pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_link) use email_link_authorization_service::EmailLinkAuthorizationService;
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_link) use email_link_request_creation_service::EmailLinkRequestCreationService;
