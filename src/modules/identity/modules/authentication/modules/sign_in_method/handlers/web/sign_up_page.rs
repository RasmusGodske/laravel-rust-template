use laravel::inertia::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_method::data_views::SignInMethodSignUpDataView;

pub async fn sign_up_page() -> laravel::Result<Page> {
    Ok(SignInMethodSignUpDataView::view().await?.render())
}
