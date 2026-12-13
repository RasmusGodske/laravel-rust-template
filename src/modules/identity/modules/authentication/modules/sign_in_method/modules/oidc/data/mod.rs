mod oidc_callback_outcome;
mod oidc_fake_choice;
mod oidc_fake_outcome;
mod oidc_refusal_reason;

pub use oidc_fake_choice::OidcFakeChoice;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_refusal_reason::OidcRefusalReason;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_callback_outcome::OidcCallbackOutcome;
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) use oidc_fake_outcome::OidcFakeOutcome;
