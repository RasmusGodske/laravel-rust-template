use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::{ApiTokenCreationOnBehalfService, ApiTokenInput};
use crate::modules::identity::modules::authentication::data::{AuthenticationError, AuthenticationTokenInput};
use crate::modules::identity::modules::authentication::data_views::AuthenticationSecurityDataView;

/// Makes a token and shows its secret in this response only.
pub async fn create_token(
    actor: Actor,
    session: Session,
    Valid(input): Valid<AuthenticationTokenInput>,
) -> laravel::Result<Page> {
    let created = ApiTokenCreationOnBehalfService::new(&actor)
        .create(ApiTokenInput {
            name: input.name,
            expires_in_days: input.expires_in_days,
            service_account_id: None,
        })
        .await
        .map_err(AuthenticationError::from)?;
    Ok(AuthenticationSecurityDataView::new(&actor)
        .view(&session, Some(created.secret), None, "tokens")
        .await?
        .render())
}
