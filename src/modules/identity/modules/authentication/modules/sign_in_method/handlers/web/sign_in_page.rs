use laravel::axum::extract::Query;
use laravel::http::Response;
use laravel::prelude::*;
use serde::Deserialize;

use crate::modules::identity::modules::authentication::modules::sign_in_method::data_views::SignInMethodSignInDataView;

/// The address kept while the person is on the second step of an email-first page.
pub(super) const EMAIL_KEY: &str = "sign_in_email";

/// What the page is opened with: an address to fill in on the first step (an invitation link carries one). Any `email` parameter, empty too, takes the person
/// back to the first step ("Use another email").
#[derive(Debug, Deserialize)]
pub struct SignInPageQuery {
    pub email: Option<String>,
}

/// The sign-in page. When a method says the person goes straight to it (one provider, the only way in, and the setting says so) it sends them there at once, except
/// when they come back with a message to read (the provider refused them, or they cancelled): then they would only be sent round again.
pub async fn sign_in_page(session: Session, Query(query): Query<SignInPageQuery>) -> laravel::Result<Response> {
    if session.get::<String>("status").is_none()
        && let Some(address) = SignInMethodSignInDataView::goes_straight_to().await?
    {
        return Ok(Response::new(Redirect::to(&address)));
    }
    let hint = match query.email {
        Some(email) => {
            session.forget(EMAIL_KEY);
            email.trim().to_lowercase()
        }
        None => String::new(),
    };
    let step_two = session.get::<String>(EMAIL_KEY);
    Ok(Response::new(
        SignInMethodSignInDataView::view(step_two, hint).await?.render(),
    ))
}
