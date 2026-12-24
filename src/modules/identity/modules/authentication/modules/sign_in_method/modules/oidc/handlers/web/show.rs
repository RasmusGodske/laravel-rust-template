use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data_views::OidcProviderShowDataView;

/// One provider.
pub async fn show(actor: Actor, Params(provider): Params<String>) -> laravel::Result<Page> {
    Ok(OidcProviderShowDataView::new(&actor).view(&provider).await?.render())
}
