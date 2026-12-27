//! A provider may own email domains: an address on one is sent straight to it, before any password. The answer depends on the domain and the configuration
//! only, never on whether the address has an account, and one domain belongs to one provider.

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

fn app_with_a_provider_that_owns_a_domain() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", "https://login.example.com"),
            ("OIDC_STAFF_CLIENT_ID", "app"),
            ("OIDC_STAFF_CLIENT_SECRET", "a-secret"),
            ("OIDC_STAFF_EMAIL_DOMAINS", "Company.example, @company.test"),
        ])
        .create()
}

#[laravel::test(app = app_with_a_provider_that_owns_a_domain)]
async fn an_address_on_the_providers_domain_goes_straight_to_it_and_any_other_goes_on_to_the_ways(
    app: Application,
) -> laravel::Result<()> {
    // Because a way answers by address, the page asks the address first.
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("email_first", true)
        .equals("email", serde_json::Value::Null);

    app.post("/auth/sign-in/next")
        .form([("email", "ada@company.example")])
        .await
        .assert_redirect_to("/auth/sign-in/oidc/staff");
    app.post("/auth/sign-in/next")
        .form([("email", "grace@COMPANY.test")])
        .await
        .assert_redirect_to("/auth/sign-in/oidc/staff");

    // Any other address keeps its place on step two, until the person asks for another.
    let next = app
        .post("/auth/sign-in/next")
        .form([("email", "ada@elsewhere.example")])
        .await;
    next.assert_redirect_to("/auth/sign-in");
    app.get("/auth/sign-in")
        .with_cookies_from(&next)
        .await
        .assert_inertia()
        .equals("email", "ada@elsewhere.example");
    app.get("/auth/sign-in?email=")
        .with_cookies_from(&next)
        .await
        .assert_inertia()
        .equals("email", serde_json::Value::Null);
    Ok(())
}

#[laravel::test(app = app_with_a_provider_that_owns_a_domain)]
async fn the_answer_is_the_same_for_an_address_with_an_account_and_one_without(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("known@elsewhere.example", false).await;
    let known = app
        .post("/auth/sign-in/next")
        .form([("email", "known@elsewhere.example")])
        .await;
    let unknown = app
        .post("/auth/sign-in/next")
        .form([("email", "nobody@elsewhere.example")])
        .await;
    assert_eq!(known.status(), unknown.status());
    assert_eq!(known.header("location"), unknown.header("location"));

    user_with_password("known@company.example", false).await;
    let known = app
        .post("/auth/sign-in/next")
        .form([("email", "known@company.example")])
        .await;
    let unknown = app
        .post("/auth/sign-in/next")
        .form([("email", "nobody@company.example")])
        .await;
    assert_eq!(known.status(), unknown.status());
    assert_eq!(known.header("location"), unknown.header("location"));
    Ok(())
}

#[laravel::test(app = app_with_a_provider_that_owns_a_domain)]
async fn one_domain_belongs_to_one_provider_and_a_bad_domain_saves_nothing(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    let provider = |key: &str, domains: &str| {
        vec![
            ("key", key.to_owned()),
            ("label", key.to_owned()),
            ("issuer", "https://login.example.com".to_owned()),
            ("client_id", "app".to_owned()),
            ("client_secret", "a-secret-value-kept-safe".to_owned()),
            ("email_domains", domains.to_owned()),
        ]
    };
    // The deployment's provider owns company.example: another cannot take it, in any case or with an @ in front.
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form(provider("partners", "@Company.example"))
        .await
        .assert_redirect();
    // Not a domain name.
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form(provider("others", "not a domain"))
        .await
        .assert_redirect();
    let keys: Vec<String> = laravel::db::table("oidc_providers").pluck("key").await?;
    assert!(keys.is_empty(), "nothing was saved: {keys:?}");
    Ok(())
}

#[laravel::test(app = app_with_a_provider_that_owns_a_domain)]
async fn a_provider_that_cannot_be_reached_brings_the_person_back_to_the_step_they_were_on_with_the_address_and_a_message(
    app: Application,
) -> laravel::Result<()> {
    // The provider's address does not answer: never a bare error page.
    let _http = laravel::http::client::fake().with("login.example.com/*", 500);
    let next = app
        .post("/auth/sign-in/next")
        .form([("email", "anna@company.example")])
        .await;
    next.assert_redirect_to("/auth/sign-in/oidc/staff");

    let failed = app.get("/auth/sign-in/oidc/staff").with_cookies_from(&next).await;
    failed.assert_redirect_to("/auth/sign-in");
    failed.assert_invalid(&["provider"]);

    // Back on the sign-in page: the email step, the address kept, the message there.
    app.get("/auth/sign-in")
        .with_cookies_from(&failed)
        .await
        .assert_inertia()
        .equals("email", "anna@company.example")
        .satisfies::<String>("errors.provider", |message| {
            message.contains("Staff") && message.contains("cannot be reached right now. Try again, or use another way.")
        });

    // The same when the provider's button is pressed with no address typed.
    let pressed = app.get("/auth/sign-in/oidc/staff").await;
    pressed.assert_redirect_to("/auth/sign-in");
    pressed.assert_invalid(&["provider"]);
    Ok(())
}

fn app_where_the_development_provider_owns_a_domain() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("OIDC_FAKE_NAME", "Company login"),
            ("OIDC_FAKE_EMAIL_DOMAINS", "company.example"),
        ])
        .create()
}

#[laravel::test(app = app_where_the_development_provider_owns_a_domain)]
async fn the_development_provider_can_be_named_and_given_a_domain_so_the_whole_way_through_can_be_tried_with_no_outside_provider(
    app: Application,
) -> laravel::Result<()> {
    // It counts as a provider: its button says what the machine called it, and an address on its domain goes to it, known or not.
    let page = app.get("/auth/sign-in").await;
    page.assert_inertia()
        .satisfies::<Vec<serde_json::Value>>("ways", |ways| {
            ways.iter().any(|way| {
                way["data"]["buttons"]
                    .as_array()
                    .is_some_and(|buttons| buttons.iter().any(|button| button["label"] == "Company login"))
            })
        })
        .equals("email_first", true);
    app.post("/auth/sign-in/next")
        .form([("email", "anna@company.example")])
        .await
        .assert_redirect_to("/dev/oidc?email=anna%40company.example");
    app.post("/auth/sign-in/next")
        .form([("email", "anna@elsewhere.example")])
        .await
        .assert_redirect_to("/auth/sign-in");
    Ok(())
}

#[laravel::test(app = app_with_a_provider_that_owns_a_domain)]
async fn the_page_asked_through_inertia_is_sent_to_the_provider_as_a_whole_window(
    app: Application,
) -> laravel::Result<()> {
    // The sign-in page sends the address as an Inertia visit: a provider is another page, so the server answers with the location, not a redirect Inertia would
    // follow and show nothing of.
    let response = app
        .post("/auth/sign-in/next")
        .header("x-inertia", "true")
        .form([("email", "anna@company.example")])
        .await;
    assert_eq!(response.status().as_u16(), 409);
    assert_eq!(response.header("x-inertia-location"), Some("/auth/sign-in/oidc/staff"));
    Ok(())
}

#[laravel::test(app = app_where_the_development_provider_owns_a_domain)]
async fn the_development_providers_form_starts_with_the_address_that_was_typed(
    app: Application,
) -> laravel::Result<()> {
    let page = app.get("/dev/oidc?email=anna%40company.example").await;
    page.assert_ok();
    assert!(
        page.text().contains("value=\"anna@company.example\""),
        "{}",
        page.text()
    );
    Ok(())
}

#[laravel::test(app = app_with_a_provider_that_owns_a_domain)]
async fn a_provider_an_admin_added_keeps_its_domains_sends_its_addresses_to_it_and_cannot_take_a_domain_that_is_taken(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    let provider = |domains: &str| {
        vec![
            ("key", "partners".to_owned()),
            ("label", "Partners".to_owned()),
            ("issuer", "https://partners.example.com".to_owned()),
            ("client_id", "app".to_owned()),
            ("client_secret", "a-secret-value-kept-safe".to_owned()),
            ("email_domains", domains.to_owned()),
        ]
    };
    // Added with a domain of its own: saved, lowercase, and an address on it goes to it.
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form(provider("Partners.example, other.example"))
        .await
        .assert_redirect();
    let saved: Vec<String> = laravel::db::table("oidc_providers").pluck("email_domains").await?;
    assert_eq!(saved, ["partners.example,other.example"]);
    app.post("/auth/sign-in/next")
        .form([("email", "pat@other.example")])
        .await
        .assert_redirect_to("/auth/sign-in/oidc/partners");

    // Changed so that it takes a domain the deployment's provider owns: refused, and what was saved stays.
    app.put("/app/settings/sign-in/oidc/partners")
        .with_cookies_from(&admin)
        .form(provider("other.example, company.example"))
        .await
        .assert_redirect();
    let saved: Vec<String> = laravel::db::table("oidc_providers").pluck("email_domains").await?;
    assert_eq!(saved, ["partners.example,other.example"]);

    // Changed to a domain nobody owns: saved, and the old one no longer goes to it.
    app.put("/app/settings/sign-in/oidc/partners")
        .with_cookies_from(&admin)
        .form(provider("new.example"))
        .await
        .assert_redirect();
    let saved: Vec<String> = laravel::db::table("oidc_providers").pluck("email_domains").await?;
    assert_eq!(saved, ["new.example"]);
    app.post("/auth/sign-in/next")
        .form([("email", "pat@other.example")])
        .await
        .assert_redirect_to("/auth/sign-in");
    Ok(())
}

fn app_with_a_mistyped_domain_in_the_environment() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", "https://login.example.com"),
            ("OIDC_STAFF_CLIENT_ID", "app"),
            ("OIDC_STAFF_CLIENT_SECRET", "a-secret"),
            ("OIDC_STAFF_EMAIL_DOMAINS", "company.example, not a domain!"),
        ])
        .create()
}

#[laravel::test(app = app_with_a_mistyped_domain_in_the_environment)]
async fn a_mistyped_domain_list_in_the_environment_starts_the_app_and_gives_the_provider_no_domain(
    app: Application,
) -> laravel::Result<()> {
    // The whole list is left out rather than half of it believed: not even the good one in it sends an address to the provider.
    app.post("/auth/sign-in/next")
        .form([("email", "anna@company.example")])
        .await
        .assert_redirect_to("/auth/sign-in");
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("email_first", false);
    Ok(())
}

fn app_with_a_provider_that_owns_no_domain() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", "https://login.example.com"),
            ("OIDC_STAFF_CLIENT_ID", "app"),
            ("OIDC_STAFF_CLIENT_SECRET", "a-secret"),
        ])
        .create()
}

#[laravel::test(app = app_with_a_provider_that_owns_no_domain)]
async fn the_address_is_asked_first_only_where_it_can_decide_something(app: Application) -> laravel::Result<()> {
    // A provider with no email domain decides nothing by address: email and the ways stand on one page, as without the provider.
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("email_first", false);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_provider_that_is_switched_off_owns_no_address_and_the_address_is_not_asked_first_for_it(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    let provider = |active: &str| {
        vec![
            ("key", "partners".to_owned()),
            ("label", "Partners".to_owned()),
            ("issuer", "https://partners.example.com".to_owned()),
            ("client_id", "app".to_owned()),
            ("client_secret", "a-secret-value-kept-safe".to_owned()),
            ("email_domains", "partners.example".to_owned()),
            ("active", active.to_owned()),
        ]
    };
    app.post("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form(provider("1"))
        .await
        .assert_redirect();
    app.post("/auth/sign-in/next")
        .form([("email", "pat@partners.example")])
        .await
        .assert_redirect_to("/auth/sign-in/oidc/partners");
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("email_first", true);

    // Switched off: the method is not on, so its domain sends nobody to it and the address decides nothing.
    app.put("/app/settings/sign-in/oidc/partners")
        .with_cookies_from(&admin)
        .form(provider("0"))
        .await
        .assert_redirect();
    app.post("/auth/sign-in/next")
        .form([("email", "pat@partners.example")])
        .await
        .assert_redirect_to("/auth/sign-in");
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("email_first", false);
    Ok(())
}
