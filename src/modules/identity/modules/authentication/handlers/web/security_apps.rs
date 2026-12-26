use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data::AuthenticationLinkQuery;
use crate::modules::identity::modules::authentication::data_views::AuthenticationSecurityDataView;

/// The connected apps: a page of its own.
pub async fn security_apps(
    actor: Actor,
    session: Session,
    laravel::axum::extract::Query(query): laravel::axum::extract::Query<AuthenticationLinkQuery>,
) -> laravel::Result<Page> {
    Ok(AuthenticationSecurityDataView::new(&actor)
        .view(&session, None, query.link, "apps")
        .await?
        .render())
}
