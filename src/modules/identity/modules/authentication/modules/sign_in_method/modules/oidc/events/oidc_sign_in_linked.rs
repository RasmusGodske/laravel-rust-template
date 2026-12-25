use super::OIDC_PROVIDER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

/// A person's account was linked to an OpenID Connect provider (at a first sign-in, by the verified email or as a new account): the entry is about the
/// provider, holds the person's id and never an email.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSignInLinked
{
    pub provider: String,
    pub user_id: String,
}

impl ActivityEvent for OidcSignInLinked {
    const KEY: &'static str = "oidc.person_linked";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(OIDC_PROVIDER_SUBJECT, &self.provider)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload {
            id: self.user_id.clone(),
        }
    }

    fn description(&self) -> String {
        "A person's account was linked to an OpenID Connect provider".to_owned()
    }
}
