use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_car_pages_and_forms_work_for_a_signed_in_person(app: Application) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;

    app.get("/app/cars")
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .component("car/Index");
    app.get("/app/cars/create")
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .component("car/Form");

    let created = app
        .post("/app/cars")
        .with_cookies_from(&session)
        .form([("name", "Estate"), ("make", "Volvo"), ("model_year", "1998")])
        .await;
    created.assert_redirect();

    let ids: Vec<String> = laravel::db::table("cars").pluck("id").await?;
    let id = &ids[0];
    app.get(format!("/app/cars/{id}"))
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .component("car/Show");
    app.get(format!("/app/cars/{id}/edit"))
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .component("car/Form");
    app.put(format!("/app/cars/{id}"))
        .with_cookies_from(&session)
        .form([("name", "Estate 2"), ("make", "Volvo"), ("model_year", "1999")])
        .await
        .assert_redirect();
    assert_eq!(
        laravel::db::table("cars").pluck::<String>("name").await?,
        vec!["Estate 2".to_owned()]
    );

    // A bad form is sent back with its errors, not saved.
    let before = laravel::db::table("cars").count().await?;
    app.post("/app/cars")
        .with_cookies_from(&session)
        .form([("name", ""), ("make", "Volvo"), ("model_year", "1998")])
        .await;
    assert_eq!(laravel::db::table("cars").count().await?, before);
    Ok(())
}
