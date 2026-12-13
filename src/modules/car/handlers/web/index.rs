use laravel::inertia::Page;

use crate::modules::car::data_views::CarIndexDataView;
use crate::modules::identity::modules::actor::Actor;

pub async fn index(actor: Actor) -> laravel::Result<Page> {
    Ok(CarIndexDataView::new(&actor).view().await?.render())
}
