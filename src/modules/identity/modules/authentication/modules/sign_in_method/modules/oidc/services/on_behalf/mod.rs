mod oidc_fake_choice_query_on_behalf_service;
mod oidc_fake_link_creation_on_behalf_service;
mod oidc_link_creation_on_behalf_service;
mod oidc_provider_creation_on_behalf_service;
mod oidc_provider_deletion_on_behalf_service;
mod oidc_provider_query_on_behalf_service;
mod oidc_provider_update_on_behalf_service;
mod oidc_sign_in_creation_on_behalf_service;
mod oidc_sign_in_query_on_behalf_service;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_fake_choice_query_on_behalf_service::OidcFakeChoiceQueryOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_fake_link_creation_on_behalf_service::OidcFakeLinkCreationOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_sign_in_creation_on_behalf_service::OidcSignInCreationOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_sign_in_query_on_behalf_service::OidcSignInQueryOnBehalfService;

pub use oidc_provider_creation_on_behalf_service::OidcProviderCreationOnBehalfService;
pub use oidc_provider_deletion_on_behalf_service::OidcProviderDeletionOnBehalfService;
pub use oidc_provider_query_on_behalf_service::OidcProviderQueryOnBehalfService;
pub use oidc_provider_update_on_behalf_service::OidcProviderUpdateOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_link_creation_on_behalf_service::OidcLinkCreationOnBehalfService;
