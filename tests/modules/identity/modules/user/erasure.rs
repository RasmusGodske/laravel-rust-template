use app::modules::activity::ActivityQueryOnBehalfService;
use app::modules::car::{CarCreationOnBehalfService, CarInput};
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use app::modules::identity::modules::user::UserDeletionOnBehalfService;
use app::modules::support::modules::testing::link_sent_to;
use laravel::testing::prelude::*;

/// Every text column of every table that holds `needle`, as "table.column".
async fn holders_of(needle: &str) -> laravel::Result<Vec<String>> {
    let tables = laravel::db::transaction(async |tx| tx.schema().tables().await).await?;
    let mut holders = Vec::new();
    for table in tables {
        let name = table.name;
        let columns = laravel::db::transaction(async |tx| tx.schema().columns(&name).await).await?;
        for column in columns {
            let kind = column.type_name.to_lowercase();
            if !(kind.contains("char") || kind.contains("text")) {
                continue;
            }
            let found = laravel::db::table(name.as_str())
                .filter(laravel::db::col(column.name.as_str()).like(format!("%{needle}%")))
                .count()
                .await?;
            if found > 0 {
                holders.push(format!("{name}.{}", column.name));
            }
        }
    }
    Ok(holders)
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn erasing_a_user_leaves_no_name_or_email_anywhere_and_old_log_rows_still_resolve(
    app: Application,
) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let user_id = user_with_password("ada.unique@example.com", false).await;
    let user = Actor::user(user_id);

    // The user signed in, made a car, and was sent a link: all of it leaves rows that must survive without the person.
    let signed_in = sign_in(&app, "ada.unique@example.com").await;
    app.get("/app/cars").with_cookies_from(&signed_in).await.assert_ok();
    CarCreationOnBehalfService::new(&user)
        .create(serde_json::from_value::<CarInput>(
            serde_json::json!({ "name": "Estate", "make": "Volvo", "model_year": 1998 }),
        )?)
        .await
        .unwrap();
    app.post("/auth/sign-in/magic-link")
        .form([("email", "ada.unique@example.com")])
        .await;
    let _ = link_sent_to("ada.unique@example.com").await;
    assert!(
        !holders_of("ada.unique@example.com").await?.is_empty(),
        "the email should be somewhere before erasure"
    );

    UserDeletionOnBehalfService::new(&admin).erase(user_id).await.unwrap();

    assert_eq!(
        holders_of("ada.unique").await?,
        Vec::<String>::new(),
        "the email still sits in a table"
    );
    assert_eq!(
        holders_of("Test User").await?,
        Vec::<String>::new(),
        "the name still sits in a table"
    );

    // The old session is dead, the sign-in methods are gone, and the log still resolves to the user's id.
    app.get("/app/cars")
        .with_cookies_from(&signed_in)
        .await
        .assert_redirect_to("/auth/sign-in");
    assert_eq!(
        laravel::db::table("password_sign_ins")
            .filter(laravel::db::col("user_id").eq(user_id))
            .count()
            .await?,
        0
    );
    let done = ActivityQueryOnBehalfService::new(&admin).done_by(user_id).await?;
    assert!(done.iter().any(|row| row.event_key == "car.created"));
    let erased = ActivityQueryOnBehalfService::new(&admin)
        .about(&app::modules::activity::SubjectRef::new("user", user_id))
        .await?;
    assert!(erased.iter().any(|row| row.event_key == "user.erased"));
    Ok(())
}
