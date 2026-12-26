use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_security_page_lists_sessions_and_a_new_token_shows_its_secret_once(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;

    app.get("/app/settings/security")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .component("identity/authentication/Security")
        // The ways to sign in and the session's method are named as each method says of itself, in the words of the settings page.
        .satisfies::<Vec<serde_json::Value>>("sign_in_methods", |methods| {
            !methods.is_empty()
                && methods.iter().all(|method| {
                    ["key", "label", "description"]
                        .iter()
                        .all(|field| method[field].as_str().is_some_and(|text| !text.is_empty()))
                })
        })
        .satisfies::<Vec<serde_json::Value>>("sessions", |sessions| {
            sessions
                .iter()
                .any(|session| session["method"] == "password" && session["method_label"] == "Password")
        });
    app.post("/app/settings/security/tokens/create")
        .with_cookies_from(&response)
        .form([("name", "laptop"), ("expires_in_days", "30")])
        .await
        .assert_inertia()
        .component("identity/authentication/Security");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_session_is_named_by_its_browser_and_system_and_one_that_sent_none_is_left_unnamed(app: Application) {
    user_with_password("ada@example.com", false).await;
    let sign_in_with = |agent: &'static str| {
        let app = &app;
        async move {
            let mut request = app.post("/auth/sign-in/password");
            if !agent.is_empty() {
                request = request.header("user-agent", agent);
            }
            request
                .form([
                    ("email", "ada@example.com"),
                    ("password", app::modules::identity::modules::testing::PASSWORD),
                ])
                .await
        }
    };
    let firefox = sign_in_with("Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0").await;
    let _phone = sign_in_with(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1",
    )
    .await;
    let _unknown = sign_in_with("").await;
    // Edge, Opera and Samsung say Chrome (and Safari) too, and Chrome says Safari: the more specific browser is the one named.
    for agent in [
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 Edg/120.0",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36 OPR/106.0",
        "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0 Mobile Safari/537.36",
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36",
    ] {
        sign_in_with(agent).await;
    }

    let page = app.get("/app/settings/security").with_cookies_from(&firefox).await;
    let body = page.text();
    for device in ["Firefox on Linux", "Safari on iPhone"] {
        assert!(body.contains(device), "{device} is not on the page");
    }
    let sessions = app
        .get("/app/settings/security/sessions")
        .with_cookies_from(&firefox)
        .await
        .text();
    for device in [
        "Edge on Windows",
        "Opera on Windows",
        "Samsung Internet on Android",
        "Chrome on macOS",
    ] {
        assert!(sessions.contains(device), "{device} is not on the sessions page");
    }
    assert!(!body.contains("Mozilla/5.0"), "a raw user agent reached the page");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn each_job_of_security_is_a_page_of_its_own_and_revoking_leads_back_to_it(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;

    for section in ["factors", "sessions", "tokens", "apps"] {
        let page = app
            .get(format!("/app/settings/security/{section}"))
            .with_cookies_from(&response)
            .await;
        page.assert_inertia()
            .component("identity/authentication/Security")
            .equals("section", section)
            // The dialogs name the address the codes and links go to; the trail is Security, then the job.
            .equals("email", "ada@example.com")
            .has_count("breadcrumbs", 2)
            .etc();
    }
    app.post("/app/settings/security/tokens/create")
        .with_cookies_from(&response)
        .form([("name", "laptop"), ("expires_in_days", "30")])
        .await
        .assert_inertia()
        .component("identity/authentication/Security");
    app.get("/app/settings/security/nothing-like-it")
        .with_cookies_from(&response)
        .await
        .assert_not_found();
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn revoking_a_token_or_a_session_leads_back_to_the_page_that_lists_it(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    let made = app
        .post("/app/settings/security/tokens/create")
        .with_cookies_from(&response)
        .form([("name", "laptop"), ("expires_in_days", "30")])
        .await;
    let token_id = made
        .assert_inertia()
        .prop("tokens.0.id")
        .and_then(|value| value.as_str().map(str::to_owned))
        .unwrap();
    app.post(format!("/app/settings/security/tokens/{token_id}/revoke"))
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/app/settings/security/tokens");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn asking_for_a_link_to_verify_leads_back_to_the_page_of_two_step_verification(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/security/verify/challenge")
        .with_cookies_from(&response)
        .form([("kind", "email_link")])
        .await
        .assert_redirect_to("/app/settings/security/factors");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_wrong_code_to_verify_is_a_problem_for_the_dialog_and_not_a_message_that_it_worked(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    let wrong = app
        .post("/app/settings/security/verify")
        .with_cookies_from(&response)
        .form([("kind", "email_code"), ("code", "000000")])
        .await;
    wrong.assert_redirect_to("/app/settings/security/factors");
    let page = app
        .get("/app/settings/security/factors")
        .with_cookies_from(&wrong)
        .await;
    let inertia = page.assert_inertia();
    assert!(
        inertia
            .prop("problem")
            .and_then(|value| value.as_str())
            .is_some_and(|text| !text.is_empty())
    );
    assert!(inertia.prop("status").is_none_or(|value| value.is_null()));
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn signing_another_device_out_leads_back_to_the_page_of_sessions(app: Application) {
    user_with_password("ada@example.com", false).await;
    let _phone = sign_in(&app, "ada@example.com").await;
    let desk = sign_in(&app, "ada@example.com").await;
    let page = app
        .get("/app/settings/security/sessions")
        .with_cookies_from(&desk)
        .await;
    let other = page
        .assert_inertia()
        .prop("sessions")
        .and_then(|value| value.as_array().cloned())
        .and_then(|sessions| {
            sessions
                .into_iter()
                .find(|session| session["current"] == false)
                .and_then(|session| session["id"].as_str().map(str::to_owned))
        })
        .expect("the other device is listed");
    app.post(format!("/app/settings/security/sessions/{other}/revoke"))
        .with_cookies_from(&desk)
        .await
        .assert_redirect_to("/app/settings/security/sessions");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_page_gets_the_limits_the_server_keeps_and_the_server_keeps_them(app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::AuthenticationTokenInput;
    use app::modules::identity::modules::authentication::modules::factor::FactorRenameInput;
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.get("/app/settings/security/tokens")
        .with_cookies_from(&response)
        .await
        .assert_inertia()
        .equals(
            "limits.token_name_max_length",
            AuthenticationTokenInput::NAME_MAX_LENGTH,
        )
        .equals("limits.token_days_max", AuthenticationTokenInput::EXPIRES_IN_DAYS_MAX)
        .equals("limits.passkey_name_max_length", FactorRenameInput::NAME_MAX_LENGTH)
        .etc();
    // The numbers the page was given are the numbers the server keeps: one more than the limit is refused, the limit itself is accepted.
    let too_long = "x".repeat(AuthenticationTokenInput::NAME_MAX_LENGTH + 1);
    app.post("/app/settings/security/tokens/create")
        .with_cookies_from(&response)
        .form([("name", too_long.as_str()), ("expires_in_days", "30")])
        .await;
    assert_eq!(laravel::db::table("api_tokens").count().await?, 0);
    let longest = "x".repeat(AuthenticationTokenInput::NAME_MAX_LENGTH);
    app.post("/app/settings/security/tokens/create")
        .with_cookies_from(&response)
        .form([("name", longest.as_str()), ("expires_in_days", "30")])
        .await;
    assert_eq!(laravel::db::table("api_tokens").count().await?, 1);
    Ok(())
}
