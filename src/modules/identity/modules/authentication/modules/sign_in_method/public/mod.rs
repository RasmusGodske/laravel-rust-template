//! What other modules may use: creating users, erasing what the methods hold, the sign-in and sign-up pages, and the handlers the
//! routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_method::data::{
    RegistrationOutcome, SignInMethodButton, SignInMethodButtonFuture, SignInMethodButtonHook, SignInMethodError,
    SignInMethodRefusalReason, SignInMethodSignUpInput,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::data_views::{
    SignInMethodMobileSignInDataView, SignInMethodSignInDataView, SignInMethodSignUpDataView,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::services::on_behalf::RegistrationCreationOnBehalfService;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::services::{
    RegistrationCreationService, SignInMethodDeletionService, SignInMethodQueryService,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::views::{
    SignInMethodMobileSignInViewData, SignInMethodSignInViewData, SignInMethodSignUpViewData,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_method::role_handlers::web;
}
