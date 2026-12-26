use laravel::axum::extract::Query;
use laravel::axum::response::Html;
use serde::Deserialize;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcFakeChoiceQueryOnBehalfService;

fn escape(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

/// What the page may be opened with: the address the person typed on the sign-in page, so the form starts with it.
#[derive(Debug, Deserialize)]
pub struct OidcFakeChooseQuery {
    pub email: Option<String>,
}

/// "Sign in as": a form that names a user. A stand-in for the provider's own consent screen.
pub async fn fake_choose(Query(query): Query<OidcFakeChooseQuery>) -> laravel::Result<Html<String>> {
    let csrf = OidcFakeChoiceQueryOnBehalfService::new(&Actor::anonymous()).form_token()?;
    Ok(Html(format!(
        "<!doctype html><title>Fake OIDC provider</title><h1>Fake OIDC provider</h1><p>Sign in as the user with this email.</p>\
         <form method=\"post\" action=\"/dev/oidc\"><input type=\"hidden\" name=\"_token\" value=\"{}\"><input name=\"email\" type=\"email\" value=\"{}\" required> <button>Continue</button></form>",
        escape(&csrf),
        escape(query.email.as_deref().unwrap_or_default())
    )))
}
