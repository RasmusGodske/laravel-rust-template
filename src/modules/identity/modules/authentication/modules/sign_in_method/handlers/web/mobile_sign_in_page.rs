use laravel::inertia::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_method::data_views::SignInMethodMobileSignInDataView;

pub async fn mobile_sign_in_page() -> laravel::Result<Page> {
    Ok(SignInMethodMobileSignInDataView::view().await?.render())
}
