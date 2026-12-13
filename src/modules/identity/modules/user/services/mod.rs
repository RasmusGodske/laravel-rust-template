pub mod on_behalf;
mod user_authorization_service;
mod user_creation_service;
mod user_deletion_service;
mod user_identity_service;
mod user_query_service;
mod user_update_service;

pub(in crate::modules::identity::modules::user) use user_authorization_service::UserAuthorizationService;
pub(in crate::modules::identity::modules::user) use user_creation_service::UserCreationService;
pub(in crate::modules::identity::modules::user) use user_deletion_service::UserDeletionService;
pub use user_identity_service::UserIdentityService;
pub(in crate::modules::identity::modules::user) use user_query_service::UserQueryService;
pub(in crate::modules::identity::modules::user) use user_update_service::UserUpdateService;
