use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data::AuthenticationLinkQuery;
use crate::modules::identity::modules::authentication::data_views::AuthenticationSecurityDataView;

/// Where the person is signed in, and what changed in how: a page of its own.
pub async fn security_sessions(
    actor: Actor,
    session: Session,
    laravel::axum::extract::Query(query): laravel::axum::extract::Query<AuthenticationLinkQuery>,
) -> laravel::Result<Page> {
    Ok(AuthenticationSecurityDataView::new(&actor)
        .view(&session, None, query.link, "sessions")
        .await?
        .render())
}
