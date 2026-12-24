use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data_views::UserInviteDataView;

/// The page that invites a user: a page of its own, with the list as its way back.
pub async fn create(actor: Actor) -> laravel::Result<Page> {
    Ok(UserInviteDataView::new(&actor).view().await.render())
}
