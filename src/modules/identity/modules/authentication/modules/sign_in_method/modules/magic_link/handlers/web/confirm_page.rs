use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::data_views::MagicLinkConfirmDataView;

pub async fn confirm_page(Params(token): Params<String>) -> laravel::Result<Page> {
    Ok(MagicLinkConfirmDataView::view(token).await?.render())
}
