use laravel::http::Response;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcLinkCreationOnBehalfService;

/// A signed-in person connects a provider's account to their own: they are sent to the provider, and the way back links it (nothing here matches an address).
pub async fn link(session: Session, actor: Actor, Params(provider): Params<String>) -> laravel::Result<Response> {
    OidcLinkCreationOnBehalfService::new(&actor)
        .start(&session, &provider)
        .await
}
