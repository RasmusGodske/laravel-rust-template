use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data_views::OidcProviderNewDataView;

/// The form that adds a provider.
pub async fn create(actor: Actor) -> laravel::Result<Page> {
    Ok(OidcProviderNewDataView::new(&actor).view().await?.render())
}
