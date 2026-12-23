use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::settings::data_views::SettingsIndexDataView;

/// The page of settings: a card for each kind, handed over by the module that owns it.
pub async fn index(actor: Actor) -> laravel::Result<Page> {
    Ok(SettingsIndexDataView::new(&actor).view().await?.render())
}
