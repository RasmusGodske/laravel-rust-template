use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::{
    DeviceKeyDeletionOnBehalfService, DeviceKeyQueryService,
};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;
use serde_json::json;

fn app_with_device_keys() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,magic_link,device_key")])
        .create()
}

/// A signed-in phone asks for its key; what comes back is shown once.
async fn issue(app: &Application, cookies: &TestResponse) -> serde_json::Value {
    let response = app
        .post("/mobile/app/device-key")
        .json(json!({ "label": "Ada's phone", "platform": "android" }))
        .with_cookies_from(cookies)
        .await;
    response.assert_ok();
    response.json()
}

#[laravel::test(app = app_with_device_keys)]
async fn a_phone_signs_back_in_with_its_key_and_the_key_is_replaced_every_time(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let normal = sign_in(&app, "ada@example.com").await;
    let issued = issue(&app, &normal).await;
    let first = issued["key"].as_str().unwrap().to_owned();

    // The database holds the hash of the key, never the key.
    let stored: Vec<String> = laravel::db::table("device_key_sign_ins").pluck("key_hash").await?;
    assert!(stored.iter().all(|hash| hash != &first));

    // No session any more: the key starts one and brings the next key.
    let back = app
        .post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": first }))
        .await;
    back.assert_ok();
    let second = back.json()["key"].as_str().unwrap().to_owned();
    assert_ne!(first, second);
    app.get("/app/cars").with_cookies_from(&back).await.assert_ok();

    let logged = laravel::db::table("sign_in_log")
        .filter(laravel::db::col("method").eq("device_key"))
        .filter(laravel::db::col("outcome").eq("succeeded"))
        .count()
        .await?;
    assert_eq!(logged, 1);

    // The newest key works again.
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": second }))
        .await
        .assert_ok();
    Ok(())
}

#[laravel::test(app = app_with_device_keys)]
async fn a_replaced_key_used_again_signs_the_phone_out_for_good(app: Application) {
    user_with_password("ada@example.com", false).await;
    let normal = sign_in(&app, "ada@example.com").await;
    let first = issue(&app, &normal).await["key"].as_str().unwrap().to_owned();
    let back = app
        .post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": first }))
        .await;
    let second = back.json()["key"].as_str().unwrap().to_owned();

    // Somebody holds a copy of the first key.
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": first }))
        .await
        .assert_unauthorized();
    // The phone's own, newest key is refused too: the phone must sign in the normal way again.
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": second }))
        .await
        .assert_unauthorized();
}

#[laravel::test(app = app_with_device_keys)]
async fn an_unknown_expired_revoked_or_disabled_key_is_refused(app: Application) {
    use app::modules::identity::modules::user::{UserDeletionOnBehalfService, UserUpdateOnBehalfService};

    let user_id = user_with_password("ada@example.com", false).await;
    let admin_id = user_with_password("root@example.com", true).await;
    let normal = sign_in(&app, "ada@example.com").await;

    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": "dk_not-a-key" }))
        .await
        .assert_unauthorized();

    // A disabled user gets no session, whatever the key.
    let issued = issue(&app, &normal).await;
    let key = issued["key"].as_str().unwrap().to_owned();
    let admin = Actor::user(admin_id);
    UserDeletionOnBehalfService::new(&admin).disable(user_id).await.unwrap();
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": key }))
        .await
        .assert_unauthorized();
    UserUpdateOnBehalfService::new(&admin).enable(user_id).await.unwrap();

    // Revoked by the owner.
    let id = issued["device"]["id"].as_str().unwrap().parse().unwrap();
    DeviceKeyDeletionOnBehalfService::new(&Actor::user(user_id))
        .revoke(id)
        .await
        .unwrap();
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": key }))
        .await
        .assert_unauthorized();

    // Expired: a key lives a year from its last use. (Disabling the user ended their session: sign in again.)
    let normal = sign_in(&app, "ada@example.com").await;
    let fresh = issue(&app, &normal).await["key"].as_str().unwrap().to_owned();
    app.travel(366.days());
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": fresh }))
        .await
        .assert_unauthorized();
}

#[laravel::test(app = app_with_device_keys)]
async fn issuing_again_for_the_same_phone_replaces_its_key_and_another_person_cannot_use_its_record(app: Application) {
    user_with_password("ada@example.com", false).await;
    user_with_password("bob@example.com", false).await;
    let ada = sign_in(&app, "ada@example.com").await;
    let bob = sign_in(&app, "bob@example.com").await;
    let issued = issue(&app, &ada).await;
    let id = issued["device"]["id"].as_str().unwrap().to_owned();

    let again = app
        .post("/mobile/app/device-key")
        .json(json!({ "label": "Ada's phone", "platform": "android", "device_id": id }))
        .with_cookies_from(&ada)
        .await;
    again.assert_ok();
    assert_eq!(again.json()["device"]["id"], issued["device"]["id"]);
    assert_ne!(again.json()["key"], issued["key"]);

    // Bob naming Ada's record gets a phone of his own instead.
    let bobs = app
        .post("/mobile/app/device-key")
        .json(json!({ "label": "Bob's phone", "platform": "ios", "device_id": id }))
        .with_cookies_from(&bob)
        .await;
    bobs.assert_ok();
    assert_ne!(bobs.json()["device"]["id"], issued["device"]["id"]);
}

#[laravel::test(app = app_with_device_keys)]
async fn a_person_sees_their_phones_and_signs_one_out(app: Application) {
    user_with_password("ada@example.com", false).await;
    user_with_password("bob@example.com", false).await;
    let ada = sign_in(&app, "ada@example.com").await;
    let bob = sign_in(&app, "bob@example.com").await;
    let issued = issue(&app, &ada).await;
    let id = issued["device"]["id"].as_str().unwrap().to_owned();

    app.get("/app/settings/phones")
        .with_cookies_from(&ada)
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/device_key/Phones");

    app.post(format!("/app/settings/phones/{id}/revoke"))
        .with_cookies_from(&bob)
        .await
        .assert_forbidden();
    app.post(format!("/app/settings/phones/{id}/revoke"))
        .with_cookies_from(&ada)
        .await
        .assert_redirect_to("/app/settings/phones");
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": issued["key"] }))
        .await
        .assert_unauthorized();
}

#[laravel::test(app = app_with_device_keys)]
async fn a_phone_registers_its_push_token_and_a_signed_out_phone_is_no_longer_a_target(
    app: Application,
) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let ada = sign_in(&app, "ada@example.com").await;
    let issued = issue(&app, &ada).await;
    let id = issued["device"]["id"].as_str().unwrap().to_owned();

    let registered = app
        .put(format!("/mobile/app/device-key/{id}/push"))
        .json(json!({ "token": "fcm-token-1" }))
        .with_cookies_from(&ada)
        .await;
    registered.assert_ok();
    assert_eq!(registered.json()["push_registered"], true);
    let targets = DeviceKeyQueryService::push_targets(user_id).await?;
    assert_eq!(targets.len(), 1);
    assert_eq!(targets[0].token, "fcm-token-1");
    assert_eq!(targets[0].platform, "android");

    DeviceKeyDeletionOnBehalfService::new(&Actor::user(user_id))
        .revoke(id.parse().unwrap())
        .await
        .unwrap();
    assert!(DeviceKeyQueryService::push_targets(user_id).await?.is_empty());
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn without_the_method_switched_on_the_sign_in_does_not_exist(app: Application) {
    app.post("/mobile/auth/sign-in/device-key")
        .json(json!({ "key": "dk_anything" }))
        .await
        .assert_not_found();
}
