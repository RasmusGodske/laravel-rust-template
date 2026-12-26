//! What other modules may use: the mail service and the type of what the fake kept, and the handler the routes tree mounts.

pub use crate::modules::support::modules::runtime::modules::outbound_mail::data::{MailDelivery, SentMail};
pub use crate::modules::support::modules::runtime::modules::outbound_mail::services::OutboundMailService;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::support::modules::runtime::modules::outbound_mail::role_handlers::web;
}
