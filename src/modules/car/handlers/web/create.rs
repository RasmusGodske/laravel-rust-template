use laravel::inertia::Page;

use crate::modules::car::data_views::CarNewFormDataView;
use crate::modules::identity::modules::actor::Actor;

pub async fn create(actor: Actor) -> laravel::Result<Page> {
    Ok(CarNewFormDataView::new(&actor).view()?.render())
}
