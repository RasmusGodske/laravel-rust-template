use app::modules::car::{CarCreationOnBehalfService, CarInput};
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_downloads_what_an_actor_did_as_csv_and_a_normal_user_cannot(app: Application) -> laravel::Result<()> {
    let admin_id = user_with_password("root@example.com", true).await;
    user_with_password("ada@example.com", false).await;
    let admin = sign_in(&app, "root@example.com").await;
    let normal = sign_in(&app, "ada@example.com").await;

    let input: CarInput =
        serde_json::from_value(serde_json::json!({ "name": "Estate", "make": "Volvo", "model_year": 1998 })).unwrap();
    CarCreationOnBehalfService::new(&Actor::user(admin_id))
        .create(input)
        .await
        .unwrap();

    let response = app
        .get(format!("/adm/actors/{admin_id}/activity-export"))
        .with_cookies_from(&admin)
        .await;
    response.assert_ok();
    response.assert_header("content-type", "text/csv; charset=utf-8");
    let body = response.text();
    assert!(body.starts_with("at,event,description,"), "no header row in:\n{body}");
    assert!(body.contains("car.created"), "no car entry in:\n{body}");

    app.get(format!("/adm/actors/{admin_id}/activity-export"))
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    Ok(())
}
