use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::DecisionInput;
use crate::modules::mcp::modules::app::services::on_behalf::OauthCodeCreationOnBehalfService;

/// The person's decision. Approving sends the client back with a single-use code; refusing sends it back with an error.
pub async fn decide(
    actor: Actor,
    Valid(input): Valid<DecisionInput>,
) -> laravel::Result<laravel::axum::http::Response<String>> {
    laravel::inertia::location(OauthCodeCreationOnBehalfService::new(&actor).decide(input).await?)
}
