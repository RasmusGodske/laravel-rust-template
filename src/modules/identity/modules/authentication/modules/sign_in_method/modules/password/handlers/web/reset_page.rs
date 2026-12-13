use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data_views::PasswordResetDataView;

pub async fn reset_page(Params(token): Params<String>) -> laravel::Result<Page> {
    Ok(PasswordResetDataView::view(token).await?.render())
}
