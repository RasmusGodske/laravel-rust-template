mod oidc_fake_choice_query_on_behalf_service;
mod oidc_fake_link_creation_on_behalf_service;
mod oidc_sign_in_creation_on_behalf_service;
mod oidc_sign_in_query_on_behalf_service;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_fake_choice_query_on_behalf_service::OidcFakeChoiceQueryOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_fake_link_creation_on_behalf_service::OidcFakeLinkCreationOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_sign_in_creation_on_behalf_service::OidcSignInCreationOnBehalfService;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_sign_in_query_on_behalf_service::OidcSignInQueryOnBehalfService;
