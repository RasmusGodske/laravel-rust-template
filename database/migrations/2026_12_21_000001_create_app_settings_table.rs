use laravel::db::Transaction;

/// What an administrator saved for the settings that modules declare: one row per setting, a secret's value kept encrypted.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("app_settings", |table| {
            table.uuid("id").primary();
            table.string("name").unique();
            table.text("value").default("");
            table.text("secret_value_encrypted").default("");
            table.timestamps();
        })
        .await
}
