use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::AuthenticatorCodeSetupCreationOnBehalfService;
use app::modules::support::modules::runtime::modules::protected_data::{
    ProtectedDataQueryService, ProtectedDataReencryptJob, ProtectedDataUpdateService,
};
use base64::Engine;
use laravel::crypt::{Cipher, Encrypter};
use laravel::db::table;
use laravel::testing::prelude::*;
use std::sync::OnceLock;

/// Two keys for the whole test binary: `old` wrote the values, `new` is the app's key and `old` its previous key.
fn keys() -> &'static (String, String) {
    static KEYS: OnceLock<(String, String)> = OnceLock::new();
    KEYS.get_or_init(|| {
        (
            Encrypter::generate_key(Cipher::Aes256Cbc),
            Encrypter::generate_key(Cipher::Aes256Cbc),
        )
    })
}

/// An application on its own database file, with a given key and previous keys. Two of them on the same file are the same
/// deployment before and after its configuration changed: what the first wrote, the second reads. (The ordinary test application
/// gets a fresh database copy each time, so it cannot show a change of key.)
fn app_on_file(file: &std::path::Path, key: &str, previous: &str) -> Application {
    app::configure()
        .for_testing(env!("CARGO_MANIFEST_DIR"))
        .with_envs([
            ("APP_ENV", "testing"),
            ("BCRYPT_ROUNDS", "4"),
            ("BROADCAST_CONNECTION", "discard"),
            ("CACHE_STORE", "memory"),
            ("FEATURE_STORE", "memory"),
            ("INERTIA_SSR", "false"),
            ("MAIL_MAILER", "log"),
            ("OTEL_SDK_DISABLED", "true"),
            ("QUEUE_CONNECTION", "sync"),
            ("SEARCH_ENGINE", "database"),
            ("SESSION_DRIVER", "memory"),
            ("SMS_SENDER", "log"),
            ("WORKFLOW_STORE", "memory"),
            ("DB_CONNECTION", "sqlite"),
        ])
        .with_env(
            "DATABASE_URL",
            format!("sqlite://{}?mode=rwc&busy_timeout=30000", file.display()),
        )
        .with_env("APP_KEY", key)
        .with_env("APP_PREVIOUS_KEYS", previous)
        .create()
}

fn database_file() -> std::path::PathBuf {
    std::env::temp_dir().join(format!("protected-data-{}.sqlite", laravel::str::uuid()))
}

fn encrypter(key: &str) -> Encrypter {
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(key.trim_start_matches("base64:"))
        .unwrap();
    Encrypter::new(bytes, Cipher::Aes256Cbc).unwrap()
}

/// The deployment while `old` is its key: `count` people begin setting up an authenticator app, through the service, so their
/// secrets are stored the way the app stores them, under `old`.
async fn people_set_up_under_the_old_key(file: &std::path::Path, count: usize) {
    let (old, _) = keys();
    if !file.exists() {
        // The first time: the database is made with the app's own `migrate` command.
        let status = std::process::Command::new(env!("CARGO_BIN_EXE_app-template"))
            .args(["migrate", "--force"])
            .env("APP_ENV", "testing")
            .env("APP_KEY", old)
            .env("DB_CONNECTION", "sqlite")
            .env("DATABASE_URL", format!("sqlite://{}?mode=rwc", file.display()))
            .status()
            .unwrap();
        assert!(status.success(), "the migration of the test database failed");
    }
    let app = app_on_file(file, old, "");
    app.scope(async || {
        for number in 0..count {
            let user_id = app::modules::identity::modules::testing::user_with_password(
                &format!("person{number}-{}@example.com", laravel::str::uuid()),
                false,
            )
            .await;
            AuthenticatorCodeSetupCreationOnBehalfService::new(&Actor::user(user_id))
                .begin()
                .await
                .unwrap();
        }
    })
    .await;
}

/// The same deployment after the configuration changed: `new` is the key, `old` a previous key.
fn rotated_app(file: &std::path::Path) -> Application {
    let (old, new) = keys();
    app_on_file(file, new, old)
}

async fn count_on_previous_key() -> u64 {
    ProtectedDataQueryService::column_statuses()
        .await
        .unwrap()
        .iter()
        .map(|column| column.count_on_previous_key)
        .sum()
}

#[tokio::test]
async fn a_rotation_can_stop_and_resume_and_every_value_stays_readable() -> laravel::Result<()> {
    let file = database_file();
    people_set_up_under_the_old_key(&file, 5).await;
    rotated_app(&file)
        .scope(async || -> laravel::Result<()> {
            assert_eq!(
                count_on_previous_key().await,
                5,
                "the check that keeps the old key says it is still in use"
            );

            // One batch of two, then stop.
            assert!(ProtectedDataUpdateService::reencrypt_batch(2).await?);
            assert_eq!(count_on_previous_key().await, 3);

            // Resume: nothing is redone or lost, and it ends.
            while ProtectedDataUpdateService::reencrypt_batch(2).await? {}
            assert_eq!(count_on_previous_key().await, 0, "now the old key may be retired");

            // Everything reads with the new key alone.
            let (_, new) = keys();
            let stored_all: Vec<String> = table("authenticator_secrets").pluck("secret_encrypted").await?;
            assert_eq!(stored_all.len(), 5);
            for stored in stored_all {
                assert!(encrypter(new).decrypt_string(&stored).is_ok());
            }
            Ok(())
        })
        .await?;
    std::fs::remove_file(&file).ok();
    Ok(())
}

#[tokio::test]
async fn a_finished_rotation_starts_again_when_a_new_value_is_on_a_previous_key() -> laravel::Result<()> {
    let file = database_file();
    people_set_up_under_the_old_key(&file, 1).await;
    rotated_app(&file)
        .scope(async || -> laravel::Result<()> {
            while ProtectedDataUpdateService::reencrypt_batch(10).await? {}
            assert_eq!(count_on_previous_key().await, 0);
            Ok(())
        })
        .await?;
    // The old key writes again (a node that was not restarted yet): a later run finds it and moves it.
    people_set_up_under_the_old_key(&file, 1).await;
    rotated_app(&file)
        .scope(async || -> laravel::Result<()> {
            assert_eq!(count_on_previous_key().await, 1);
            while ProtectedDataUpdateService::reencrypt_batch(10).await? {}
            assert_eq!(count_on_previous_key().await, 0);
            Ok(())
        })
        .await?;
    std::fs::remove_file(&file).ok();
    Ok(())
}

fn app_without_a_key() -> Application {
    app::modules::support::modules::testing::configure()
        .with_env("APP_KEY", "")
        .create()
}

/// The app refuses to boot: nothing is served, nothing is written with a guessed key.
#[laravel::test(app = app_without_a_key)]
#[should_panic(expected = "no usable key")]
async fn the_app_does_not_start_without_a_key(_app: Application) {}

/// The commands for a person run as a named administrator: anyone else is refused, and an unknown email gives no actor at all.
#[laravel::test(app = app::modules::support::modules::testing::create)]
async fn only_an_administrator_may_look_after_the_encrypted_values(_app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::user::{
        ProtectedDataQueryOnBehalfService, ProtectedDataUpdateOnBehalfService, UserAdministratorResolutionService,
    };
    let user_id = app::modules::identity::modules::testing::user_with_password("plain@example.com", false).await;
    assert!(
        ProtectedDataQueryOnBehalfService::new(&Actor::user(user_id))
            .column_statuses()
            .await
            .is_err()
    );
    assert!(
        ProtectedDataUpdateOnBehalfService::new(&Actor::user(user_id))
            .reencrypt(1)
            .await
            .is_err()
    );
    assert!(
        UserAdministratorResolutionService::by_email("nobody@example.com")
            .await?
            .is_none()
    );
    let actor = UserAdministratorResolutionService::by_email(" Plain@Example.com ")
        .await?
        .expect("found by email, whatever the case");
    assert_eq!(actor.user_id(), Some(user_id));
    Ok(())
}

#[laravel::test(app = app::modules::support::modules::testing::create)]
async fn only_an_administrator_may_run_the_retention_by_hand(_app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::AuthenticationRetentionUpdateOnBehalfService;
    let user_id = app::modules::identity::modules::testing::user_with_password("plain2@example.com", false).await;
    assert!(
        AuthenticationRetentionUpdateOnBehalfService::new(&Actor::user(user_id))
            .run()
            .await
            .is_err()
    );
    Ok(())
}

#[tokio::test]
async fn the_scheduled_job_run_twice_leaves_the_same_state() -> laravel::Result<()> {
    let file = database_file();
    people_set_up_under_the_old_key(&file, 3).await;
    rotated_app(&file)
        .scope(async || -> laravel::Result<()> {
            ProtectedDataReencryptJob::scheduled().dispatch().await?;
            assert_eq!(count_on_previous_key().await, 0);
            let after_first: Vec<String> = table("authenticator_secrets").pluck("secret_encrypted").await?;
            ProtectedDataReencryptJob::scheduled().dispatch().await?;
            assert_eq!(count_on_previous_key().await, 0);
            let after_second: Vec<String> = table("authenticator_secrets").pluck("secret_encrypted").await?;
            assert_eq!(
                after_first, after_second,
                "the second run found nothing to move and changed nothing"
            );
            Ok(())
        })
        .await?;
    std::fs::remove_file(&file).ok();
    Ok(())
}

/// The command that makes the key runs before there is one (the app refuses to start without it, but not for this command).
#[test]
fn the_key_command_runs_when_there_is_no_key() {
    let dir = std::env::temp_dir().join(format!("key-generate-{}", laravel::str::uuid()));
    std::fs::create_dir_all(&dir).unwrap();
    std::fs::write(dir.join(".env"), "APP_KEY=\n").unwrap();
    let output = std::process::Command::new(env!("CARGO_BIN_EXE_app-template"))
        .arg("key:generate")
        .current_dir(&dir)
        .env("APP_ENV", "testing")
        .env_remove("APP_KEY")
        .output()
        .unwrap();
    assert!(
        output.status.success(),
        "key:generate failed without a key: {}",
        String::from_utf8_lossy(&output.stderr)
    );
    let written = std::fs::read_to_string(dir.join(".env")).unwrap();
    assert!(written.contains("APP_KEY=base64:"), "the key was written: {written}");
    std::fs::remove_dir_all(&dir).ok();
}

/// An admin saves a secret setting and adds an OpenID Connect provider while `old` is the deployment's key: both are stored under it.
async fn a_secret_setting_and_a_provider_under_the_old_key(file: &std::path::Path) {
    let (old, _) = keys();
    people_set_up_under_the_old_key(file, 0).await;
    app_on_file(file, old, "")
        .scope(async || {
            let admin = Actor::user(app::modules::identity::modules::testing::user_with_password("root@example.com", true).await);
            app::modules::app_setting::AppSettingUpdateOnBehalfService::new(&admin)
                .save_many(vec![("test.secret", "a-setting-secret".to_owned())])
                .await
                .unwrap();
            app::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcProviderCreationOnBehalfService::new(&admin)
                .create(
                    serde_json::from_value(serde_json::json!({
                        "key": "staff",
                        "label": "Staff",
                        "issuer": "https://login.example.com",
                        "client_id": "app",
                        "client_secret": "a-provider-secret",
                    }))
                    .unwrap(),
                )
                .await
                .unwrap();
        })
        .await;
}

#[tokio::test]
async fn a_saved_provider_secret_and_a_saved_setting_secret_move_to_the_new_key_and_stay_readable()
-> laravel::Result<()> {
    let file = database_file();
    a_secret_setting_and_a_provider_under_the_old_key(&file).await;
    rotated_app(&file)
        .scope(async || -> laravel::Result<()> {
            assert_eq!(count_on_previous_key().await, 2, "both are on the old key");
            while ProtectedDataUpdateService::reencrypt_batch(10).await? {}
            assert_eq!(count_on_previous_key().await, 0, "now the old key may be retired");

            let (_, new) = keys();
            for (table_name, column) in [
                ("oidc_providers", "client_secret_encrypted"),
                ("app_settings", "secret_value_encrypted"),
            ] {
                let stored: Vec<String> = table(table_name).pluck(column).await?;
                assert!(
                    stored.iter().any(|value| encrypter(new).decrypt_string(value).is_ok()),
                    "{table_name} has no value under the new key"
                );
            }
            // Read through the services, as the app does, with the new key alone.
            assert_eq!(
                app::modules::app_setting::AppSettingQueryService::read("test.secret")
                    .await
                    .unwrap()
                    .value,
                "a-setting-secret"
            );
            Ok(())
        })
        .await?;
    std::fs::remove_file(&file).ok();
    Ok(())
}

/// A refresh token a provider gave, stored the way the OpenID Connect method stores it, but under `old`.
async fn a_refresh_token_stored_under_the_old_key(file: &std::path::Path) {
    let (old, _) = keys();
    // The database is made, and a person set up, by the first helper; then a token of the provider's, encrypted under the old key.
    people_set_up_under_the_old_key(file, 1).await;
    let app = app_on_file(file, old, "");
    app.scope(async || {
        let stamp = "2026-12-31T00:00:00+00:00";
        table("oidc_refresh_tokens")
            .insert(
                laravel::db::Values::new()
                    .set("id", laravel::str::uuid().to_string())
                    .set("user_id", laravel::str::uuid().to_string())
                    .set("provider", "staff")
                    .set("subject", "a-person-at-the-provider")
                    .set(
                        "refresh_token_encrypted",
                        encrypter(old).encrypt_string("the-refresh-token").unwrap(),
                    )
                    .set("checked_at", stamp)
                    .set("created_at", stamp)
                    .set("updated_at", stamp),
            )
            .await
            .unwrap();
    })
    .await;
}

#[tokio::test]
async fn the_refresh_tokens_of_a_provider_move_to_the_new_key_with_the_other_values() -> laravel::Result<()> {
    let file = database_file();
    a_refresh_token_stored_under_the_old_key(&file).await;
    rotated_app(&file)
        .scope(async || -> laravel::Result<()> {
            let statuses = ProtectedDataQueryService::column_statuses().await?;
            let tokens = statuses
                .iter()
                .find(|column| column.name == "oidc_refresh_tokens.refresh_token_encrypted")
                .expect("the tokens are a protected column");
            assert_eq!(
                tokens.count_on_previous_key, 1,
                "the check that keeps the old key sees the token"
            );

            while ProtectedDataUpdateService::reencrypt_batch(10).await? {}

            let (_, new) = keys();
            let stored: Vec<String> = table("oidc_refresh_tokens").pluck("refresh_token_encrypted").await?;
            assert_eq!(
                encrypter(new).decrypt_string(&stored[0]).unwrap(),
                "the-refresh-token",
                "it reads with the new key alone, and is the same token"
            );
            Ok(())
        })
        .await?;
    std::fs::remove_file(&file).ok();
    Ok(())
}
