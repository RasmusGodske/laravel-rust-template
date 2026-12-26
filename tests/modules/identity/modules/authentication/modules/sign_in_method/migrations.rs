//! Each method's table has a migration of its own: made from an empty database, and left as it is in a database that already has the table from the migration
//! that once held it.

use app::modules::identity::modules::authentication::modules::sign_in_method::RegistrationCreationService;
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

/// The tables the methods have migrations of their own for: read from the migrations, so the test names no method.
fn method_tables() -> Vec<String> {
    let mut tables: Vec<String> = std::fs::read_dir("database/migrations")
        .unwrap()
        .filter_map(|entry| entry.ok()?.file_name().into_string().ok())
        .filter_map(|name| {
            let table = name.strip_suffix("_table.rs")?.rsplit("_create_").next()?.to_owned();
            table.ends_with("_sign_ins").then_some(table)
        })
        .collect();
    tables.sort();
    tables
}

async fn rows_in_the_method_tables() -> laravel::Result<Vec<u64>> {
    let mut counts = Vec::new();
    for name in method_tables() {
        counts.push(table(name.as_str()).count().await?);
    }
    Ok(counts)
}

#[tokio::test]
async fn a_database_from_before_the_tables_had_migrations_of_their_own_keeps_what_it_has() -> laravel::Result<()> {
    assert!(!method_tables().is_empty());
    let file = database_file();
    // From empty: every method's table is made.
    migrate(&file);
    let rows = app_on_file(&file)
        .scope(async || -> laravel::Result<Vec<u64>> {
            assert!(rows_in_the_method_tables().await?.iter().all(|count| *count == 0));
            // A database at 0.24.0 had the tables, with a person in them, and no record of the new migrations: forget those, and run again.
            RegistrationCreationService::create_first_admin("Ada", "ada@example.com", Some("a-long-password-123"))
                .await?;
            table("migrations")
                .filter(laravel::db::col("migration").contains("_sign_ins_table"))
                .delete()
                .await?;
            rows_in_the_method_tables().await
        })
        .await?;
    assert!(rows.iter().any(|count| *count > 0), "somebody is in a method's table");
    migrate(&file);
    app_on_file(&file)
        .scope(async || -> laravel::Result<()> {
            assert_eq!(rows_in_the_method_tables().await?, rows, "the people kept their rows");
            Ok(())
        })
        .await?;
    std::fs::remove_file(&file).ok();
    Ok(())
}
