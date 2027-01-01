use super::OIDC_PROVIDER_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

/// A provider no longer lets a person in, and the sessions they had started through it ended: the entry is about the provider, holds the person's id and never
/// an email.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSessionEnded
{
    pub provider: String,
    pub user_id: String,
}

impl ActivityEvent for OidcSessionEnded {
    const KEY: &'static str = "oidc.session_ended";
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
        "A provider no longer lets a person in: the sessions they started through it ended".to_owned()
    }
}
