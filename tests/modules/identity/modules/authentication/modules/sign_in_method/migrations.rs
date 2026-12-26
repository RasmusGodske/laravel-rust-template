//! Each method's table has a migration of its own: made from an empty database, and left as it is in a database that already has the table from the migration
//! that once held it.

use app::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::MagicLinkSignInCreationService;
use laravel::db::table;
use laravel::testing::prelude::*;

fn database_file() -> std::path::PathBuf {
    std::env::temp_dir().join(format!("method-tables-{}.sqlite", laravel::str::uuid()))
}

fn migrate(file: &std::path::Path) {
    let status = std::process::Command::new(env!("CARGO_BIN_EXE_app-template"))
        .args(["migrate", "--force"])
        .env("APP_ENV", "testing")
        .env(
            "APP_KEY",
            laravel::crypt::Encrypter::generate_key(laravel::crypt::Cipher::Aes256Cbc),
        )
        .env("DB_CONNECTION", "sqlite")
        .env("DATABASE_URL", format!("sqlite://{}?mode=rwc", file.display()))
        .status()
        .unwrap();
    assert!(status.success(), "the migration failed");
}

/// An application on the database file, the way the protected-data tests make theirs (the ordinary test application has a database copy of its own).
fn app_on_file(file: &std::path::Path) -> Application {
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
            ("SESSION_DRIVER", "memory"),
            ("SMS_SENDER", "log"),
            ("WORKFLOW_STORE", "memory"),
            ("DB_CONNECTION", "sqlite"),
        ])
        .with_env(
            "DATABASE_URL",
            format!("sqlite://{}?mode=rwc&busy_timeout=30000", file.display()),
        )
        .with_env("APP_KEY", key())
        .create()
}

fn key() -> &'static str {
    static KEY: std::sync::OnceLock<String> = std::sync::OnceLock::new();
    KEY.get_or_init(|| laravel::crypt::Encrypter::generate_key(laravel::crypt::Cipher::Aes256Cbc))
}

const METHOD_TABLES: [&str; 3] = ["password_sign_ins", "magic_link_sign_ins", "oidc_sign_ins"];

#[tokio::test]
async fn a_database_from_before_the_tables_had_migrations_of_their_own_keeps_what_it_has() -> laravel::Result<()> {
    let file = database_file();
    // From empty: every method's table is made.
    migrate(&file);
    let rows = app_on_file(&file)
        .scope(async || -> laravel::Result<u64> {
            for name in METHOD_TABLES {
                assert_eq!(table(name).count().await?, 0, "{name} exists");
            }
            // A database at 0.24.0 had the tables and a person in one, and no record of the new migrations: forget those, and run again.
            let user_id = app::modules::identity::modules::testing::user_with_password("ada@example.com", false).await;
            MagicLinkSignInCreationService::enroll(user_id).await?;
            table("migrations")
                .filter(laravel::db::col("migration").contains("_sign_ins_table"))
                .delete()
                .await?;
            table("magic_link_sign_ins").count().await
        })
        .await?;
    assert!(rows > 0);
    migrate(&file);
    app_on_file(&file)
        .scope(async || -> laravel::Result<()> {
            assert_eq!(
                table("magic_link_sign_ins").count().await?,
                rows,
                "the people kept their rows"
            );
            Ok(())
        })
        .await?;
    std::fs::remove_file(&file).ok();
    Ok(())
}
