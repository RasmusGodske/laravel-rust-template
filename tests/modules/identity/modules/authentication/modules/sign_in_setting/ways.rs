//! The ways to sign in that are on and work: the sign-in page gets those, the settings say why one that is on is not shown, a save that would leave no way is
//! refused with the reason, and a key whose module is gone is ignored.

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

fn app_with_a_method_whose_module_is_gone() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,carrier_pigeon")])
        .create()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_page_gets_the_ways_that_are_on_by_default_in_order_each_with_its_group_and_data(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn")
        .equals("ways.0.key", "password")
        .equals("ways.0.group", "email")
        .equals("ways.0.data.forgot_password", true)
        .equals("ways.1.key", "magic_link")
        .equals("ways.1.group", "email")
        .equals("ways.2.key", "passkey")
        .equals("ways.2.group", "one_press")
        .equals("ways.2.fills_email_field", true)
        .has_count("ways", 3)
        .equals("email_first", false)
        .equals("nothing_works", serde_json::Value::Null);
    Ok(())
}

#[laravel::test(app = app_where_mail_goes_nowhere)]
async fn where_mail_goes_nowhere_there_is_no_email_link_and_no_forgot_password_and_the_settings_say_why(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;

    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .has_count("ways", 2)
        .equals("ways.0.key", "password")
        .equals("ways.0.data.forgot_password", false)
        .equals("ways.1.key", "passkey");

    // The email link stays on, and the page of settings says why it is not shown.
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("settings.0.value", "password,magic_link,passkey")
        .equals("methods.1.key", "magic_link")
        .satisfies::<String>("methods.1.why_not_working", |why| why.contains("MAIL_MAILER is log"))
        .equals("methods.0.why_not_working", serde_json::Value::Null);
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
        .form([("methods", "password,magic_link")])
        .await
        .assert_redirect();
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("settings.0.source", "saved")
        .equals("settings.0.value", "password,magic_link");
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
        .satisfies::<String>("nothing_works", |message| {
            message.contains("AUTH_METHODS") && message.contains("MAIL_MAILER is log")
        });
    Ok(())
}

#[laravel::test(app = app_with_a_method_whose_module_is_gone)]
async fn a_key_no_module_registers_any_more_is_ignored_and_the_rest_still_works(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .has_count("ways", 1)
        .equals("ways.0.key", "password")
        .equals("nothing_works", serde_json::Value::Null);
    Ok(())
}

#[test]
fn the_variable_the_log_names_is_the_one_the_setting_is_read_from() {
    use app::modules::app_setting::AppSettingDeclaration;
    use app::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettings;
    let declaration = inventory::iter::<AppSettingDeclaration>
        .into_iter()
        .find(|declaration| declaration.name == "sign_in.methods")
        .expect("the setting is declared");
    assert_eq!(declaration.environment_name, SignInSettings::METHODS_VARIABLE);
}
