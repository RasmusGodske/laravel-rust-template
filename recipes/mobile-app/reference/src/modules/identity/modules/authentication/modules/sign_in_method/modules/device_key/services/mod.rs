mod device_key_authorization_service;
mod device_key_creation_service;
mod device_key_deletion_service;
mod device_key_query_service;
mod device_key_update_service;
pub mod on_behalf;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) use device_key_authorization_service::DeviceKeyAuthorizationService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) use device_key_creation_service::DeviceKeyCreationService;
pub use device_key_deletion_service::DeviceKeyDeletionService;
pub use device_key_query_service::DeviceKeyQueryService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) use device_key_update_service::DeviceKeyUpdateService;
