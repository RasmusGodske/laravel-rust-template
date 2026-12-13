use crate::modules::support::modules::runtime::modules::outbound_mail::models::InboxMessage;

/// The one place what the fake mailer kept is removed.
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) struct InboxMessageDeletionService;

impl InboxMessageDeletionService {
    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) async fn forget(
        recipient: &str,
    ) -> laravel::Result<()> {
        InboxMessage::query()
            .filter(InboxMessage::recipient.eq(recipient))
            .delete()
            .await?;
        Ok(())
    }
}
