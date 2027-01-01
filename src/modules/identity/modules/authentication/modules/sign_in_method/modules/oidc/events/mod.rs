mod oidc_email_not_vouched;
mod oidc_provider_changed;
mod oidc_provider_created;
mod oidc_provider_removed;
mod oidc_provider_subject;
mod oidc_provider_visibility;
mod oidc_session_ended;
mod oidc_sign_in_linked;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_provider_changed::OidcProviderChanged;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_provider_created::OidcProviderCreated;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_provider_removed::OidcProviderRemoved;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_provider_subject::OIDC_PROVIDER_SUBJECT;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_sign_in_linked::OidcSignInLinked;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_session_ended::OidcSessionEnded;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_email_not_vouched::OidcEmailNotVouched;
