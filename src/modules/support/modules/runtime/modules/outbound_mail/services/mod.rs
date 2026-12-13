mod inbox_message_creation_service;
mod inbox_message_deletion_service;
mod inbox_message_query_service;
mod outbound_mail_service;

pub(in crate::modules::support::modules::runtime::modules::outbound_mail) use inbox_message_creation_service::InboxMessageCreationService;
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) use inbox_message_deletion_service::InboxMessageDeletionService;
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) use inbox_message_query_service::InboxMessageQueryService;
pub use outbound_mail_service::OutboundMailService;
