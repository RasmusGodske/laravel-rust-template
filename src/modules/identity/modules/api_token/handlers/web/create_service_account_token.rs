use laravel::inertia::Page;
use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::data::{ApiTokenInput, ApiTokenServiceAccountInput};
use crate::modules::identity::modules::api_token::services::on_behalf::ApiTokenCreationOnBehalfService;
use crate::modules::identity::modules::service_account::ServiceAccountIndexDataView;

/// Makes a token for a service account and shows its secret in this response only.
pub async fn create_service_account_token(
    actor: Actor,
    Params(id): Params<Uuid>,
    Valid(input): Valid<ApiTokenServiceAccountInput>,
) -> laravel::Result<Page> {
    let made = ApiTokenCreationOnBehalfService::new(&actor)
        .create(ApiTokenInput {
            name: input.name,
            expires_in_days: input.expires_in_days,
            service_account_id: Some(id),
        })
        .await?;
    Ok(ServiceAccountIndexDataView::new(&actor)
        .view(Some(made.secret))
        .await?
        .render())
}
