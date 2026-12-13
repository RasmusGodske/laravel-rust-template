use app::modules::activity::{ActivityQueryOnBehalfService, SubjectRef};
use app::modules::car::{CarCreatedPayload, CarCreationOnBehalfService, CarInput};
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::api_token::{ApiTokenCreationOnBehalfService, ApiTokenInput};
use app::modules::identity::modules::testing::user_with_password;
use laravel::testing::prelude::*;

fn car_input(name: &str) -> CarInput {
    serde_json::from_value(serde_json::json!({ "name": name, "make": "Volvo", "model_year": 1998 })).unwrap()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn changing_a_car_leaves_exactly_one_entry_and_a_rolled_back_change_leaves_none(
    _app: Application,
) -> laravel::Result<()> {
    let user = user_with_password("ada@example.com", false).await;
    let actor = Actor::user(user);
    let car = CarCreationOnBehalfService::new(&actor)
        .create(car_input("Estate"))
        .await
        .unwrap();

    let entries = ActivityQueryOnBehalfService::new(&actor)
        .about(&SubjectRef::new("car", &car.id))
        .await?;
    assert_eq!(entries.len(), 1);
    assert_eq!(entries[0].event_key, "car.created");

    // The same change inside a transaction that fails: neither the car nor the entry survives.
    let before = laravel::db::table("activity_entries").count().await?;
    let failed: laravel::Result<()> = laravel::db::transaction(async |_| {
        CarCreationOnBehalfService::new(&actor)
            .create(car_input("Doomed"))
            .await
            .map_err(|_| laravel::Error::msg("write"))?;
        Err(laravel::Error::msg("roll back"))
    })
    .await;
    assert!(failed.is_err());
    assert_eq!(laravel::db::table("activity_entries").count().await?, before);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_entry_made_through_a_token_names_the_token_as_performer_and_the_user_as_principal(
    _app: Application,
) -> laravel::Result<()> {
    let user = user_with_password("ada@example.com", false).await;
    let made = ApiTokenCreationOnBehalfService::new(&Actor::user(user))
        .create(ApiTokenInput {
            name: "ci".into(),
            expires_in_days: 1,
            service_account_id: None,
        })
        .await
        .unwrap();
    let token_id = made.token.id.parse().unwrap();
    let through_token = Actor::api_token_of_user(token_id, user);

    let car = CarCreationOnBehalfService::new(&through_token)
        .create(car_input("Wagon"))
        .await
        .unwrap();
    let entries = ActivityQueryOnBehalfService::new(&through_token)
        .about(&SubjectRef::new("car", &car.id))
        .await?;

    assert_eq!(entries[0].performer_kind, "api_token");
    assert_eq!(entries[0].performer_id.as_deref(), Some(made.token.id.as_str()));
    assert_eq!(entries[0].principal_kind, "user");
    assert_eq!(entries[0].principal_id, Some(user.to_string()));
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_payload_reads_back_into_its_modules_typed_payload(_app: Application) -> laravel::Result<()> {
    let actor = Actor::user(user_with_password("ada@example.com", false).await);
    let car = CarCreationOnBehalfService::new(&actor)
        .create(car_input("Estate"))
        .await
        .unwrap();
    let entries = ActivityQueryOnBehalfService::new(&actor)
        .about(&SubjectRef::new("car", &car.id))
        .await?;
    let payload: CarCreatedPayload = entries[0].payload_as().unwrap();
    assert_eq!(payload, CarCreatedPayload { car_id: car.id });
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_reader_who_may_not_see_a_subject_sees_none_of_its_entries(_app: Application) -> laravel::Result<()> {
    // Entries about a user are for admins: the user module's authorization service says so.
    let subject = user_with_password("ada@example.com", false).await;
    let other = Actor::user(user_with_password("bob@example.com", false).await);
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let about = SubjectRef::new("user", subject.to_string());

    let seen_by_admin = ActivityQueryOnBehalfService::new(&admin).about(&about).await?;
    assert!(!seen_by_admin.is_empty());
    let seen_by_other = ActivityQueryOnBehalfService::new(&other).about(&about).await?;
    assert!(seen_by_other.is_empty());
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn what_an_actor_did_lists_their_entries(_app: Application) -> laravel::Result<()> {
    let user = user_with_password("ada@example.com", false).await;
    let actor = Actor::user(user);
    CarCreationOnBehalfService::new(&actor)
        .create(car_input("A"))
        .await
        .unwrap();
    CarCreationOnBehalfService::new(&actor)
        .create(car_input("B"))
        .await
        .unwrap();
    let done = ActivityQueryOnBehalfService::new(&actor).done_by(user).await?;
    assert_eq!(done.iter().filter(|row| row.event_key == "car.created").count(), 2);
    Ok(())
}
