use laravel::inertia::Page;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data_views::OidcProviderIndexDataView;

/// The providers.
pub async fn index(actor: Actor) -> laravel::Result<Page> {
    Ok(OidcProviderIndexDataView::new(&actor).view().await?.render())
}
