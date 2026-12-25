use laravel::http::Response;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::modules::sign_in_method::data_views::SignInMethodSignInDataView;

/// The sign-in page. When a method says the person goes straight to it (one provider, the only way in, and the setting says so) it sends them there at
/// once, except when they come back with a message to read (the provider refused them, or they cancelled): then they would only be sent round again.
pub async fn sign_in_page(session: Session) -> laravel::Result<Response> {
    if session.get::<String>("status").is_none()
        && let Some(address) = SignInMethodSignInDataView::goes_straight_to().await?
    {
        return Ok(Response::new(Redirect::to(&address)));
    }
    Ok(Response::new(SignInMethodSignInDataView::view().await?.render()))
}
