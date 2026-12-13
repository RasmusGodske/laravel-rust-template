use crate::modules::support::modules::runtime::modules::outbound_mail::data::SentMail;
use crate::modules::support::modules::runtime::modules::outbound_mail::models::InboxMessage;

/// Reads what the fake mailer kept.
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) struct InboxMessageQueryService;

impl InboxMessageQueryService {
    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) async fn sent_to(
        recipient: &str,
    ) -> laravel::Result<Vec<SentMail>> {
        let found = InboxMessage::query()
            .filter(InboxMessage::recipient.eq(recipient))
            .order_by(InboxMessage::created_at.desc())
            .get()
            .await?;
        Ok(found.into_iter().map(SentMail::from_model).collect())
    }

    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) async fn all()
    -> laravel::Result<Vec<SentMail>> {
        let found = InboxMessage::query()
            .order_by(InboxMessage::created_at.desc())
            .limit(200)
            .get()
            .await?;
        Ok(found.into_iter().map(SentMail::from_model).collect())
    }
}
