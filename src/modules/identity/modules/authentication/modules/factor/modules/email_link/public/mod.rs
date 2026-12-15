//! What other modules may use: the on-behalf services that mail a link, use one, and set the factor up.

pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::services::on_behalf::{
    EmailLinkConsumeUpdateOnBehalfService, EmailLinkRequestCreationOnBehalfService, EmailLinkSetupCreationOnBehalfService,
    EmailLinkUsabilityQueryOnBehalfService,
    EmailLinkVerifyUpdateOnBehalfService,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::role_handlers::web;
}
