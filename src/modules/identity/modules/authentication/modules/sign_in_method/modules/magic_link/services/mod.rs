mod magic_link_authorization_service;
mod magic_link_consume_update_service;
mod magic_link_request_creation_service;
mod magic_link_setting_method_service;
mod magic_link_sign_in_creation_service;
mod magic_link_sign_in_deletion_service;
mod magic_link_sign_in_query_service;
mod magic_link_usability_query_service;
pub mod on_behalf;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) use magic_link_authorization_service::MagicLinkAuthorizationService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) use magic_link_consume_update_service::MagicLinkConsumeUpdateService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) use magic_link_request_creation_service::MagicLinkRequestCreationService;
pub use magic_link_sign_in_creation_service::MagicLinkSignInCreationService;
pub use magic_link_sign_in_deletion_service::MagicLinkSignInDeletionService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) use magic_link_sign_in_query_service::MagicLinkSignInQueryService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) use magic_link_usability_query_service::MagicLinkUsabilityQueryService;
