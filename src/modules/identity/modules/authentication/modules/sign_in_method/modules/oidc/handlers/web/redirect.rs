use laravel::auth::social::Provider;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcSignInQueryOnBehalfService;

/// Sends the visitor to the provider.
pub async fn redirect(Params(provider): Params<Provider>) -> laravel::Result<Redirect> {
    OidcSignInQueryOnBehalfService::new(&Actor::anonymous()).redirect(provider)
}
