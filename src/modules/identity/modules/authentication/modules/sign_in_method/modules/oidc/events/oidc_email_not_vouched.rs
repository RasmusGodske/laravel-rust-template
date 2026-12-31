use super::OIDC_PROVIDER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

/// A person signed in at a provider that did not vouch for their address, so no account was made or linked: the entry is about the provider and holds no address.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcEmailNotVouched
{
    pub provider: String,
}

impl ActivityEvent for OidcEmailNotVouched {
    const KEY: &'static str = "oidc.email_not_vouched";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(OIDC_PROVIDER_SUBJECT, &self.provider)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload {
            id: self.provider.clone(),
        }
    }

    fn description(&self) -> String {
        "A sign-in at the provider was refused because it did not vouch for the person's address (its email_verified claim is not true)".to_owned()
    }
}
