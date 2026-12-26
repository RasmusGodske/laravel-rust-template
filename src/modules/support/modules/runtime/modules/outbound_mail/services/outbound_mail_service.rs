use laravel::mail::{self, Message};

use super::{InboxMessageCreationService, InboxMessageDeletionService, InboxMessageQueryService};
use crate::modules::support::modules::runtime::modules::outbound_mail::config::MailDriverConfig;
use crate::modules::support::modules::runtime::modules::outbound_mail::data::{MailDelivery, SentMail};

/// Sends mail through the real mailer, or keeps it in the local inbox when the fake is the driver.
pub struct OutboundMailService;

impl OutboundMailService {
    pub async fn send(recipient: &str, subject: &str, body: &str) -> laravel::Result<()> {
        if Self::uses_fake() {
            InboxMessageCreationService::keep(recipient, subject, body).await
        } else {
            mail::to(recipient)
                .send(Message::new().subject(subject).text(body))
                .await?;
            Ok(())
        }
    }

    /// Everything the fake kept for an address, newest first. Empty with the real driver.
    pub async fn sent_to(recipient: &str) -> laravel::Result<Vec<SentMail>> {
        InboxMessageQueryService::sent_to(recipient).await
    }

    pub async fn all_sent() -> laravel::Result<Vec<SentMail>> {
        InboxMessageQueryService::all().await
    }

    /// Removes what the fake kept for an address. A real mailer keeps nothing here.
    pub async fn forget(recipient: &str) -> laravel::Result<()> {
        InboxMessageDeletionService::forget(recipient).await
    }

    /// Where what is sent goes now: the fake's inbox, a mailer that sends, or one that only writes a log (the default mailer is `log` until `MAIL_MAILER` says
    /// otherwise). A `failover` mailer sends when any mailer it names does.
    #[must_use]
    pub fn delivery() -> MailDelivery {
        if Self::uses_fake() {
            return MailDelivery::KeptInDevelopmentInbox;
        }
        let mail = &laravel::config().mail;
        let sends = |name: &str| name != "log";
        let sent = match mail.mailers.get(&mail.default) {
            Some(laravel::config::mail::MailerConfig::Failover(failover)) => {
                failover.mailers.iter().any(|name| sends(name))
            }
            _ => sends(&mail.default),
        };
        if sent {
            MailDelivery::Sent
        } else {
            MailDelivery::NotSent {
                mailer: mail.default.clone(),
            }
        }
    }

    fn uses_fake() -> bool {
        let config = laravel::config();
        match config.section::<MailDriverConfig>().driver.as_str() {
            "fake" => true,
            "real" => false,
            _ => !config.app.env.is_production(),
        }
    }
}
