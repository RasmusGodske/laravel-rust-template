//! What other modules may use: the services that set, verify and forget a password, the inputs, and the handlers the routes tree
//! mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::{
    PasswordForgotInput, PasswordResetInput, PasswordSignInInput,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data_views::PasswordResetDataView;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::{
    PasswordSignInDeletionService, PasswordSignInQueryService, PasswordSignInUpdateService, PasswordVerifyQueryService,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::views::PasswordResetViewData;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::role_handlers::web;
}
