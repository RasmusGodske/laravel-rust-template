use laravel::inertia::Page;
use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::car::data_views::CarEditFormDataView;
use crate::modules::identity::modules::actor::Actor;

pub async fn edit(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Page> {
    Ok(CarEditFormDataView::new(&actor).view(id).await?.render())
}
