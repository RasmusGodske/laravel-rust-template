mod oidc_account_creation_service;
mod oidc_authorization_service;
mod oidc_fake_link_creation_service;
mod oidc_fake_provider_service;
mod oidc_sign_in_creation_service;
mod oidc_sign_in_deletion_service;
mod oidc_sign_in_query_service;
pub mod on_behalf;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_account_creation_service::OidcAccountCreationService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_authorization_service::OidcAuthorizationService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_fake_link_creation_service::OidcFakeLinkCreationService;
pub use oidc_fake_provider_service::OidcFakeProviderService;
pub use oidc_sign_in_creation_service::OidcSignInCreationService;
pub use oidc_sign_in_deletion_service::OidcSignInDeletionService;
pub use oidc_sign_in_query_service::OidcSignInQueryService;
