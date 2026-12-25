use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcSignInQueryOnBehalfService;

/// Sends the visitor to the provider with this key.
pub async fn redirect(session: Session, Params(provider): Params<String>) -> laravel::Result<Redirect> {
    OidcSignInQueryOnBehalfService::new(&Actor::anonymous())
        .redirect(&session, &provider)
        .await
}
