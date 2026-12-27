//! What other modules may use: the one registration a method submits, and the registered methods in order.

pub use crate::modules::identity::modules::authentication::modules::sign_in_registry::data::{
    SignInMethodRegistration, SignInRegistryButton, SignInRegistryFuture, SignInRegistryNewAccount, SignInRegistryPage,
    SignInRegistrySetting, SignInRegistrySwitch,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_registry::services::SignInRegistryQueryService;
