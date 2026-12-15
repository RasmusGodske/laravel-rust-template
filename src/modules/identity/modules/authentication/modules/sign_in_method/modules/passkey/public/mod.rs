//! What other modules may use: the handlers the routes tree mounts.

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey::role_handlers::web;
}
