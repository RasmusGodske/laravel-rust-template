use laravel::axum::Json;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::data::AuthenticatorCodeSetup;
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::services::on_behalf::AuthenticatorCodeSetupCreationOnBehalfService;

/// Makes a secret and answers with what the person adds to their app. The secret is shown here and never again.
pub async fn begin_setup(actor: Actor) -> laravel::Result<Json<AuthenticatorCodeSetup>> {
    let setup = AuthenticatorCodeSetupCreationOnBehalfService::new(&actor)
        .begin()
        .await
        .map_err(laravel::Error::from)?;
    Ok(Json(setup))
}
