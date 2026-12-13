use laravel::inertia::Page;
use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data_views::UserActivityDataView;

pub async fn activity(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Page> {
    Ok(UserActivityDataView::new(&actor).view(id).await?.render())
}
