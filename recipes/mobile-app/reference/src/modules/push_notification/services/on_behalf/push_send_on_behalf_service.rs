use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::push_notification::data::{PushError, PushMessage, PushSendReport};
use crate::modules::push_notification::services::{PushNotificationAuthorizationService, PushSendService};

/// Sending a push, for an actor: it asks the authorization service, checks the message, then calls the send service.
pub struct PushSendOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> PushSendOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Sends to every live phone of a user that registered a token. The url, if any, is a path on this site.
    pub async fn send_to_user(&self, user_id: Uuid, message: PushMessage) -> Result<PushSendReport, PushError> {
        if let Some(refusal) =
            PushNotificationAuthorizationService::may_send_this_push_notification(self.actor, &user_id)
                .await
                .refusal
        {
            return Err(PushError::Refused(refusal));
        }
        if let Some(url) = &message.url
            && (!url.starts_with('/') || url.starts_with("//"))
        {
            return Err(PushError::BadUrl);
        }
        Ok(PushSendService::send_to_user(user_id, &message).await?)
    }
}
