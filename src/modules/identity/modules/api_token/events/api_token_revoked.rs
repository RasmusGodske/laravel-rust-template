use super::API_TOKEN_SUBJECT;
use crate::modules::activity::{ActivityEvent, ActivityIdPayload, SubjectRef};

pub(in crate::modules::identity::modules::api_token) struct ApiTokenRevoked {
    pub id: String,
}

impl ActivityEvent for ApiTokenRevoked {
    const KEY: &'static str = "api_token.revoked";
    type Payload = ActivityIdPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(API_TOKEN_SUBJECT, &self.id)
    }

    fn payload(&self) -> Self::Payload {
        ActivityIdPayload { id: self.id.clone() }
    }

    fn description(&self) -> String {
        "An API token was revoked".to_owned()
    }
}
