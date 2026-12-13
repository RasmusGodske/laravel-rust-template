use laravel::inertia::Page;

use crate::modules::identity::modules::authentication::modules::sign_in_method::data_views::SignInMethodSignInDataView;

pub async fn sign_in_page() -> Page {
    SignInMethodSignInDataView::view().render()
}
