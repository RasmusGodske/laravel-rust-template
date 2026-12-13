use laravel::inertia::Page;

use crate::modules::car::data_views::CarMobileIndexDataView;
use crate::modules::identity::modules::actor::Actor;

pub async fn mobile_index(actor: Actor) -> laravel::Result<Page> {
    Ok(CarMobileIndexDataView::new(&actor).view().await?.render())
}
