//! The email link works only where mail really arrives: otherwise it stays on, is not shown, and the settings say why; "Forgot password?" goes with it.

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

fn app_where_mail_goes_nowhere() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("MAIL_DRIVER", "real"), ("MAIL_MAILER", "log")])
        .create()
}

fn app_where_only_the_link_is_on_and_mail_goes_nowhere() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("MAIL_DRIVER", "real"),
            ("MAIL_MAILER", "log"),
            ("AUTH_METHODS", "magic_link"),
        ])
        .create()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn where_mail_is_kept_for_a_developer_the_link_and_forgot_password_are_shown(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .equals("ways.0.key", "password")
        .equals("ways.0.data.forgot_password", true)
        .equals("ways.1.key", "magic_link")
        .equals("ways.1.group", "email");
    Ok(())
}

#[laravel::test(app = app_where_mail_goes_nowhere)]
async fn where_mail_goes_nowhere_there_is_no_email_link_and_no_forgot_password_and_the_settings_say_why(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;

    let page = app.get("/auth/sign-in").await;
    page.assert_inertia()
        .equals("ways.0.key", "password")
        .equals("ways.0.data.forgot_password", false)
        .satisfies::<Vec<serde_json::Value>>("ways", |ways| ways.iter().all(|way| way["key"] != "magic_link"));

    // The email link stays on, and the page of settings says why it is not shown.
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .satisfies::<Vec<serde_json::Value>>("methods", |methods| {
            methods.iter().any(|method| {
                method["key"] == "magic_link"
                    && method["why_not_working"]
                        .as_str()
                        .is_some_and(|why| why.contains("MAIL_MAILER is log"))
            })
        })
        .satisfies::<String>("settings.0.value", |value| {
            value.split(',').any(|key| key == "magic_link")
        });
    Ok(())
}

#[laravel::test(app = app_where_mail_goes_nowhere)]
async fn a_save_that_leaves_no_way_that_works_is_refused_with_the_reason_and_saves_nothing(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;

    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form([("methods", "magic_link")])
        .await
        .assert_redirect();
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .satisfies::<String>("errors.methods", |message| message.contains("MAIL_MAILER is log"))
        .equals("settings.0.source", "default");
    let saved: Vec<String> = laravel::db::table("app_settings").pluck("name").await?;
    assert!(saved.is_empty(), "nothing was saved: {saved:?}");

    // With a way that works beside it, the link may be on: it is on, and not shown.
    app.put("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .form([("methods", "magic_link,password")])
        .await
        .assert_redirect();
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("settings.0.source", "saved")
        .equals("settings.0.value", "magic_link,password");
    Ok(())
}

#[laravel::test(app = app_where_only_the_link_is_on_and_mail_goes_nowhere)]
async fn when_the_environment_leaves_no_way_the_page_says_so_plainly_instead_of_being_empty(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .has_count("ways", 0)
        .satisfies::<String>("nothing_works_message", |message| {
            !message.contains("AUTH_METHODS") && !message.contains("MAIL_MAILER")
        });
    Ok(())
}

fn app_where_sign_up_is_open_and_only_the_link_is_on_and_mail_goes_nowhere() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("MAIL_DRIVER", "real"),
            ("MAIL_MAILER", "log"),
            ("AUTH_METHODS", "magic_link"),
            ("AUTH_SIGN_UP", "open"),
        ])
        .create()
}

#[laravel::test(app = app_where_sign_up_is_open_and_only_the_link_is_on_and_mail_goes_nowhere)]
async fn signing_up_is_closed_while_the_only_way_a_new_account_could_sign_in_does_not_work(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-up").await.assert_not_found();
    Ok(())
}
