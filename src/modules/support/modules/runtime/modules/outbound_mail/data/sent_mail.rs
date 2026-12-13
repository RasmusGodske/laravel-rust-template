use crate::modules::support::modules::runtime::modules::outbound_mail::models::InboxMessage;

/// A message the fake mailer kept.
#[derive(Clone, Debug)]
pub struct SentMail {
    pub recipient: String,
    pub subject: String,
    pub body: String,
}

impl SentMail {
    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) fn from_model(
        message: InboxMessage,
    ) -> Self {
        Self {
            recipient: message.recipient,
            subject: message.subject,
            body: message.body,
        }
    }
}
