use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data_views::SignInSettingShowDataView;

/// The page of the sign-in settings.
pub async fn show(actor: Actor) -> laravel::Result<Page> {
    Ok(SignInSettingShowDataView::new(&actor).view().await?.render())
}
