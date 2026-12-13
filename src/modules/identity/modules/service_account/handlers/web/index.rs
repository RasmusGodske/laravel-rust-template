use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data_views::ServiceAccountIndexDataView;

pub async fn index(actor: Actor) -> laravel::Result<Page> {
    Ok(ServiceAccountIndexDataView::new(&actor).view(None).await?.render())
}
