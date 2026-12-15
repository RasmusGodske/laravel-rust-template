use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::{
    DeviceKeyCreationOnBehalfService, DeviceKeyIssueInput, DeviceKeyUpdateOnBehalfService,
};
use app::modules::identity::modules::testing::user_with_password;
use app::modules::push_notification::{PushError, PushMessage, PushSendOnBehalfService, PushSendService};
use laravel::testing::prelude::*;

fn message() -> PushMessage {
    PushMessage {
        title: "Hello".into(),
        body: "Something happened".into(),
        url: Some("/mobile/app/cars".into()),
    }
}

/// A phone of the user with a push token, made through the services the app uses.
async fn phone_with_token(user_id: laravel::str::Uuid, token: &str) {
    let actor = Actor::user(user_id);
    let issued = DeviceKeyCreationOnBehalfService::new(&actor)
        .issue(DeviceKeyIssueInput {
            label: "Phone".into(),
            platform: "android".into(),
            device_id: None,
        })
        .await
        .unwrap();
    DeviceKeyUpdateOnBehalfService::new(&actor)
        .register_push_token(issued.device.id.parse().unwrap(), Some(token.to_owned()))
        .await
        .unwrap();
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_person_sends_to_their_own_phones_and_the_fake_keeps_what_was_sent(_app: Application) {
    let user_id = user_with_password("ada@example.com", false).await;
    phone_with_token(user_id, "token-ada-1").await;

    let report = PushSendOnBehalfService::new(&Actor::user(user_id))
        .send_to_user(user_id, message())
        .await
        .unwrap();
    assert_eq!((report.sent, report.failed, report.disabled), (1, 0, false));
    assert_eq!(PushSendService::fake_sent_to("token-ada-1")[0].message, message());
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn only_the_person_or_an_admin_may_send_and_a_url_must_be_a_path_on_this_site(_app: Application) {
    let ada = user_with_password("ada@example.com", false).await;
    let bob = user_with_password("bob@example.com", false).await;
    let admin = user_with_password("root@example.com", true).await;
    phone_with_token(ada, "token-ada-2").await;

    let refused = PushSendOnBehalfService::new(&Actor::user(bob))
        .send_to_user(ada, message())
        .await;
    assert!(matches!(refused, Err(PushError::Refused(_))));
    assert!(PushSendService::fake_sent_to("token-ada-2").is_empty());

    let by_admin = PushSendOnBehalfService::new(&Actor::user(admin))
        .send_to_user(ada, message())
        .await
        .unwrap();
    assert_eq!(by_admin.sent, 1);

    let elsewhere = PushMessage {
        url: Some("https://example.com/phish".into()),
        ..message()
    };
    let bad = PushSendOnBehalfService::new(&Actor::user(ada))
        .send_to_user(ada, elsewhere)
        .await;
    assert!(matches!(bad, Err(PushError::BadUrl)));
}

fn app_without_a_sender() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("PUSH_DRIVER", "disabled")])
        .create()
}

#[laravel::test(app = app_without_a_sender)]
async fn without_a_sender_nothing_is_attempted_and_the_report_says_so(_app: Application) {
    let user_id = user_with_password("ada@example.com", false).await;
    phone_with_token(user_id, "token-ada-3").await;

    let report = PushSendOnBehalfService::new(&Actor::user(user_id))
        .send_to_user(user_id, message())
        .await
        .unwrap();
    assert!(report.disabled);
    assert_eq!(report.sent, 0);
    assert!(PushSendService::fake_sent_to("token-ada-3").is_empty());
}

fn app_with_a_broken_firebase_account() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("PUSH_DRIVER", "fcm"),
            ("FCM_PROJECT_ID", "example-project"),
            (
                "FCM_SERVICE_ACCOUNT_JSON",
                r#"{"client_email":"a@example.com","private_key":"not a key"}"#,
            ),
        ])
        .create()
}

#[laravel::test(app = app_with_a_broken_firebase_account)]
async fn a_firebase_account_that_cannot_sign_is_a_failure_in_the_report_not_a_silent_success(_app: Application) {
    let user_id = user_with_password("ada@example.com", false).await;
    phone_with_token(user_id, "token-ada-4").await;

    let report = PushSendOnBehalfService::new(&Actor::user(user_id))
        .send_to_user(user_id, message())
        .await
        .unwrap();
    assert_eq!((report.sent, report.failed, report.disabled), (0, 1, false));
}
