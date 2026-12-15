mod modules;
mod revocation;
mod sign_in_steps;
mod security;

use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_guest_is_sent_to_sign_in(app: Application) {
    app.get("/app/cars").await.assert_redirect_to("/auth/sign-in");
}
