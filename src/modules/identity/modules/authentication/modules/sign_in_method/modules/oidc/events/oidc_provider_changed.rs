use super::OIDC_PROVIDER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

/// An OpenID Connect provider was changed: the entry holds the provider's key and never its secret.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderChanged
{
    pub key: String,
}

impl ActivityEvent for OidcProviderChanged {
    const KEY: &'static str = "oidc.provider_changed";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(OIDC_PROVIDER_SUBJECT, &self.key)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.key.clone() }
    }

    fn description(&self) -> String {
        "An OpenID Connect provider was changed".to_owned()
    }
}
