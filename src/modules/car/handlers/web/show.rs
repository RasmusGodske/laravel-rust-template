use laravel::inertia::Page;
use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::car::data_views::CarShowDataView;
use crate::modules::identity::modules::actor::Actor;

pub async fn show(actor: Actor, Params(id): Params<Uuid>) -> laravel::Result<Page> {
    Ok(CarShowDataView::new(&actor).view(id).await?.render())
}
