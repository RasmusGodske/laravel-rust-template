use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data::AuthenticationLinkQuery;
use crate::modules::identity::modules::authentication::data_views::AuthenticationSecurityDataView;

/// How the person signs in, and the second steps: a page of its own.
pub async fn security_factors(
    actor: Actor,
    session: Session,
    laravel::axum::extract::Query(query): laravel::axum::extract::Query<AuthenticationLinkQuery>,
) -> laravel::Result<Page> {
    Ok(AuthenticationSecurityDataView::new(&actor)
        .view(&session, None, query.link, "factors")
        .await?
        .render())
}
