//! What other modules may use: enrolling and forgetting a user, the input, and the handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::data::MagicLinkRequestInput;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::data_views::MagicLinkConfirmDataView;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::{
    MagicLinkSignInCreationService, MagicLinkSignInDeletionService,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::views::MagicLinkConfirmViewData;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::role_handlers::web;
}
