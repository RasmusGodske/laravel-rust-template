use crate::modules::identity::modules::testing::data::PASSWORD;
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;

/// Signs in by password and returns the response that carries the session cookie.
pub async fn sign_in(app: &Application, email: &str) -> TestResponse {
    app.post("/auth/sign-in/password")
        .form([("email", email), ("password", PASSWORD)])
        .await
}
