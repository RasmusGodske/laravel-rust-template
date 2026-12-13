mod test_application_service;
mod test_mail_service;

pub use test_application_service::{configure, create};
pub use test_mail_service::link_sent_to;
