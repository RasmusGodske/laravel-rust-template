//! What other modules may use: the page's data view and view data, and the handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data_views::SecondFactorDataView;
pub use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::views::SecondFactorViewData;
pub use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::{SecondFactorAuthenticatorSetup, SecondFactorInput, SecondFactorLinkQuery, SecondFactorOutcome, SecondFactorPasskeyInput,
    SecondFactorPasskeyOptionsInput};
pub use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::on_behalf::SecondFactorUpdateOnBehalfService;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::role_handlers::web;
}
