use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data_views::AuthenticationSecurityDataView;

pub async fn security(actor: Actor, session: Session) -> laravel::Result<Page> {
    Ok(AuthenticationSecurityDataView::new(&actor)
        .view(&session, None)
        .await?
        .render())
}
