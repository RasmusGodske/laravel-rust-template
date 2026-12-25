use laravel::prelude::*;
use laravel::validation::InvalidInput;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderRecordError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcProviderDeletionOnBehalfService;

/// Removes a provider; the list is where the person lands.
pub async fn destroy(actor: Actor, Params(provider): Params<String>) -> laravel::Result<Redirect> {
    match OidcProviderDeletionOnBehalfService::new(&actor).delete(&provider).await {
        Ok(()) => Ok(Redirect::route(super::index, ())),
        // The last way in is not removed: the page says why and the provider stays.
        Err(OidcProviderRecordError::Invalid { field, message }) => {
            Ok(Redirect::back().with_errors(InvalidInput::new().with(field, message)))
        }
        Err(other) => Err(other.into()),
    }
}
