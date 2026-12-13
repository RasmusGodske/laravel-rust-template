use laravel::model::create;

use crate::modules::support::modules::runtime::modules::outbound_mail::models::InboxMessage;

/// The one place the fake mailer keeps a message.
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) struct InboxMessageCreationService;

impl InboxMessageCreationService {
    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) async fn keep(
        recipient: &str,
        subject: &str,
        body: &str,
    ) -> laravel::Result<()> {
        create!(InboxMessage {
            recipient,
            subject,
            body
        })
        .await?;
        Ok(())
    }
}
