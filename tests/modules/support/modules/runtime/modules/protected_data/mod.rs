use app::modules::support::modules::runtime::modules::protected_data::{
    ProtectedDataQueryService, ProtectedDataUpdateService,
};
use base64::Engine;
use laravel::crypt::{Cipher, Encrypter};
use laravel::db::{table, values};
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

fn rotated_app() -> Application {
    let (old, new) = keys();
    app::modules::support::modules::testing::configure()
        .with_env("APP_KEY", new.clone())
        .with_env("APP_PREVIOUS_KEYS", old.clone())
        .create()
}

fn encrypter(key: &str) -> Encrypter {
    let bytes = base64::engine::general_purpose::STANDARD
        .decode(key.trim_start_matches("base64:"))
        .unwrap();
    Encrypter::new(bytes, Cipher::Aes256Cbc).unwrap()
}

/// Rows as they were stored before the key changed: written with the old key.
async fn store_with_old_key(count: usize) {
    let (old, _) = keys();
    for number in 0..count {
        let secret = encrypter(old)
            .encrypt_string(&format!("JBSWY3DPEHPK3PXP{number}"))
            .unwrap();
        table("authenticator_secrets")
            .insert(values! {
                id: laravel::str::uuid(),
                user_id: laravel::str::uuid(),
                secret_encrypted: secret,
                confirmed: false,
                created_at: laravel::now(),
                updated_at: laravel::now(),
            })
            .await
            .unwrap();
    }
}

async fn count_on_previous_key() -> u64 {
    ProtectedDataQueryService::status()
        .await
        .unwrap()
        .iter()
        .map(|column| column.count_on_previous_key)
        .sum()
}

#[laravel::test(app = rotated_app)]
async fn a_rotation_can_stop_and_resume_and_every_value_stays_readable(_app: Application) -> laravel::Result<()> {
    store_with_old_key(5).await;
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
        assert!(
            encrypter(new)
                .decrypt_string(&stored)
                .unwrap()
                .starts_with("JBSWY3DPEHPK3PXP")
        );
    }
    Ok(())
}

#[laravel::test(app = rotated_app)]
async fn a_finished_rotation_starts_again_when_a_new_value_is_on_a_previous_key(
    _app: Application,
) -> laravel::Result<()> {
    store_with_old_key(1).await;
    while ProtectedDataUpdateService::reencrypt_batch(10).await? {}
    assert_eq!(count_on_previous_key().await, 0);
    store_with_old_key(1).await;
    assert_eq!(count_on_previous_key().await, 1);
    while ProtectedDataUpdateService::reencrypt_batch(10).await? {}
    assert_eq!(count_on_previous_key().await, 0);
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
