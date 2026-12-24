use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data_views::ServiceAccountNewDataView;

/// The page that makes a service account: a page of its own, with the list as its way back.
pub async fn create(actor: Actor) -> laravel::Result<Page> {
    Ok(ServiceAccountNewDataView::new(&actor).view().await.render())
}
