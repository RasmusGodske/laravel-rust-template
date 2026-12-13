use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data_views::UserIndexDataView;

pub async fn index(actor: Actor) -> laravel::Result<Page> {
    Ok(UserIndexDataView::new(&actor).view().await?.render())
}
