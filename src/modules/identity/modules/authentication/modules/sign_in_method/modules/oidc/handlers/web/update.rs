use laravel::prelude::*;
use laravel::validation::InvalidInput;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderInput, OidcProviderRecordError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcProviderUpdateOnBehalfService;

/// Changes a provider. A value that is not one the field may have is shown on the field, and nothing is changed.
pub async fn update(
    actor: Actor,
    Params(provider): Params<String>,
    Valid(input): Valid<OidcProviderInput>,
) -> laravel::Result<Redirect> {
    match OidcProviderUpdateOnBehalfService::new(&actor)
        .update(&provider, input)
        .await
    {
        Ok(()) => Ok(Redirect::route(super::show, provider)),
        Err(OidcProviderRecordError::Invalid { field, message }) => {
            Ok(Redirect::back().with_errors(InvalidInput::new().with(field, message)))
        }
        Err(other) => Err(other.into()),
    }
}
