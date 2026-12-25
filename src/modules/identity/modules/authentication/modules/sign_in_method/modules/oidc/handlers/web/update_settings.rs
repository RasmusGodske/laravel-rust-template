use laravel::prelude::*;
use laravel::validation::InvalidInput;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcGoStraightInput, OidcProviderRecordError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcProviderUpdateOnBehalfService;

/// Saves whether the sign-in page goes straight to the provider.
pub async fn update_settings(actor: Actor, Valid(input): Valid<OidcGoStraightInput>) -> laravel::Result<Redirect> {
    match OidcProviderUpdateOnBehalfService::new(&actor)
        .save_go_straight(input)
        .await
    {
        Ok(()) => Ok(Redirect::route(super::index, ())),
        Err(OidcProviderRecordError::Invalid { field, message }) => {
            Ok(Redirect::back().with_errors(InvalidInput::new().with(field, message)))
        }
        Err(other) => Err(other.into()),
    }
}
