mod email_code_authorization_service;
mod email_code_challenge_creation_service;
mod email_code_challenge_query_service;
mod email_code_challenge_update_service;
pub mod on_behalf;

pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) use email_code_authorization_service::EmailCodeAuthorizationService;
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) use email_code_challenge_creation_service::EmailCodeChallengeCreationService;
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) use email_code_challenge_query_service::EmailCodeChallengeQueryService;
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) use email_code_challenge_update_service::EmailCodeChallengeUpdateService;
