use laravel::prelude::*;
use laravel::validation::InvalidInput;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderInput, OidcProviderRecordError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcProviderCreationOnBehalfService;

/// Adds a provider and opens its page. A value that is not one the field may have is shown on the field, and nothing is added.
pub async fn store(actor: Actor, Valid(input): Valid<OidcProviderInput>) -> laravel::Result<Redirect> {
    match OidcProviderCreationOnBehalfService::new(&actor).create(input).await {
        Ok(key) => Ok(Redirect::route(super::show, key)),
        Err(OidcProviderRecordError::Invalid { field, message }) => {
            Ok(Redirect::back().with_errors(InvalidInput::new().with(field, message)))
        }
        Err(other) => Err(other.into()),
    }
}
