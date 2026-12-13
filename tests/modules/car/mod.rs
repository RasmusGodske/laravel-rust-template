mod pages;

use app::modules::car::{CarCreationOnBehalfService, CarIndexDataView, CarInput};
use app::modules::identity::modules::actor::Actor;
use laravel::testing::prelude::*;

fn actor() -> Actor {
    Actor::user(laravel::str::uuid())
}

fn input(name: &str) -> CarInput {
    serde_json::from_value(serde_json::json!({ "name": name, "make": "Volvo", "model_year": 1998 })).unwrap()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_car_can_be_created_and_listed(_app: Application) -> laravel::Result<()> {
    let actor = actor();
    CarCreationOnBehalfService::new(&actor)
        .create(input("Estate"))
        .await
        .unwrap();
    let index = CarIndexDataView::new(&actor).view().await.unwrap();

    assert_eq!(index.cars.len(), 1);
    assert_eq!(index.cars[0].name, "Estate");
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_cars_page_refuses_a_guest(app: Application) {
    app.get("/app/cars").await.assert_redirect_to("/auth/sign-in");
}
