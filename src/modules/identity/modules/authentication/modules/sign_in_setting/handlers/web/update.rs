use laravel::prelude::*;
use laravel::validation::InvalidInput;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingError, SignInSettingsInput,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::on_behalf::SignInSettingUpdateOnBehalfService;

/// Saves what the page sent. A value that is not one the setting may have is shown on the setting's field, and nothing is saved.
pub async fn update(actor: Actor, Valid(input): Valid<SignInSettingsInput>) -> laravel::Result<Redirect> {
    match SignInSettingUpdateOnBehalfService::new(&actor).save(input).await {
        Ok(()) => Ok(Redirect::route(super::show, ())),
        Err(SignInSettingError::Invalid { key, message }) => {
            Ok(Redirect::back().with_errors(InvalidInput::new().with(key, message)))
        }
        Err(other) => Err(other.into()),
    }
}
