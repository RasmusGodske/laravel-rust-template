use laravel::db::Transaction;

/// The password method: one row per user holding the hash, never on the user. A project that made this table with the migration that once held it keeps it as it is.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    if tx.schema().has_table("password_sign_ins").await? {
        return Ok(());
    }
    tx.schema()
        .create("password_sign_ins", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").unique();
            table.string("password_hash");
            table.timestamps();
        })
        .await
}
