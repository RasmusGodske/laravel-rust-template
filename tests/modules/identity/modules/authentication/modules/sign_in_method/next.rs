//! The first step of the sign-in page: what comes next for an address. It depends on the address and the configuration only, never on whether an account
//! exists, and it is limited per address.

use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_known_and_an_unknown_address_get_the_same_answer(app: Application) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let known = app
        .post("/auth/sign-in/next")
        .form([("email", "ada@example.com")])
        .await;
    let unknown = app
        .post("/auth/sign-in/next")
        .form([("email", "nobody@example.com")])
        .await;
    known.assert_redirect();
    unknown.assert_redirect();
    assert_eq!(known.status(), unknown.status());
    assert_eq!(known.header("location"), unknown.header("location"));
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn one_address_is_asked_about_only_so_often_in_a_minute(app: Application) -> laravel::Result<()> {
    for _ in 0..10 {
        app.post("/auth/sign-in/next")
            .form([("email", "ada@example.com")])
            .await
            .assert_redirect();
    }
    app.post("/auth/sign-in/next")
        .form([("email", "ada@example.com")])
        .await
        .assert_status(429);
    // Another address is another count.
    app.post("/auth/sign-in/next")
        .form([("email", "grace@example.com")])
        .await
        .assert_redirect();
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_link_that_brings_an_address_starts_on_the_first_step_with_it_filled_in(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in?email=Ada@Example.com")
        .await
        .assert_inertia()
        .equals("email_hint", "ada@example.com")
        .equals("email", serde_json::Value::Null);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn one_client_may_ask_about_only_so_many_different_addresses_in_a_minute_by_the_limit_of_every_guest_page(
    app: Application,
) -> laravel::Result<()> {
    for number in 0..120 {
        app.post("/auth/sign-in/next")
            .form([("email", format!("person{number}@example.com").as_str())])
            .await
            .assert_redirect();
    }
    app.post("/auth/sign-in/next")
        .form([("email", "one-more@example.com")])
        .await
        .assert_status(429);
    Ok(())
}
