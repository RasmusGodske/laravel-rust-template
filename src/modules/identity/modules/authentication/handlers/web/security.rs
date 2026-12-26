use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data::AuthenticationLinkQuery;
use crate::modules::identity::modules::authentication::data_views::AuthenticationSecurityDataView;

/// The page of cards: one card for each part of sign-in and security.
pub async fn security(
    actor: Actor,
    session: Session,
    laravel::axum::extract::Query(query): laravel::axum::extract::Query<AuthenticationLinkQuery>,
) -> laravel::Result<Page> {
    Ok(AuthenticationSecurityDataView::new(&actor)
        .view(&session, None, query.link, "")
        .await?
        .render())
}
