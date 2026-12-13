use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data_views::UserProfileDataView;

pub async fn profile(actor: Actor) -> laravel::Result<Page> {
    Ok(UserProfileDataView::new(&actor).view().await?.render())
}
