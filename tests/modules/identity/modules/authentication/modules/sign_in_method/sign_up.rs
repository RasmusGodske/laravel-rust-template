use app::modules::identity::modules::authentication::modules::sign_in_method::{
    RegistrationCreationOnBehalfService, RegistrationOutcome,
};
use app::modules::identity::modules::testing::{PASSWORD, user_with_password};
use laravel::testing::prelude::*;

fn app_with_open_sign_up() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("AUTH_SIGN_UP", "open")
        .create()
}

fn app_with_both() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("AUTH_SIGN_UP", "both")
        .create()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn invite_only_is_the_default_so_sign_up_is_closed(app: Application) {
    app.get("/auth/sign-up").await.assert_not_found();
    let outcome = RegistrationCreationOnBehalfService::new(&app::modules::identity::modules::actor::Actor::anonymous())
        .sign_up(
            serde_json::from_value(serde_json::json!({"name": "X", "email": "x@example.com"})).unwrap(),
            None,
        )
        .await
        .unwrap();
    assert_eq!(outcome, RegistrationOutcome::Refused);
}

#[laravel::test(app = app_with_open_sign_up)]
async fn open_sign_up_is_a_config_change_alone(app: Application) {
    app.get("/auth/sign-up").await.assert_ok();
    let created = app
        .post("/auth/sign-up")
        .form([
            ("name", "Grace"),
            ("email", "grace@example.com"),
            ("password", PASSWORD),
        ])
        .await;
    created.assert_redirect_to("/app");
    app.get("/app/cars").with_cookies_from(&created).await.assert_ok();
}

#[laravel::test(app = app_with_both)]
async fn both_lets_people_sign_up_and_admins_invite(_app: Application) -> laravel::Result<()> {
    let admin = user_with_password("root@example.com", true).await;
    let invited = RegistrationCreationOnBehalfService::new(&app::modules::identity::modules::actor::Actor::user(admin))
        .invite(serde_json::from_value(
            serde_json::json!({"name": "Invited", "email": "invited@example.com"}),
        )?)
        .await?;
    assert!(matches!(invited, RegistrationOutcome::Created(_)));
    let signed_up =
        RegistrationCreationOnBehalfService::new(&app::modules::identity::modules::actor::Actor::anonymous())
            .sign_up(
                serde_json::from_value(serde_json::json!({"name": "Self", "email": "self@example.com"}))?,
                None,
            )
            .await?;
    assert!(matches!(signed_up, RegistrationOutcome::Created(_)));
    Ok(())
}
