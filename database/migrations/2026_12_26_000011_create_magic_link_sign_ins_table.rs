use laravel::db::Transaction;

/// The magic link method: one row per user who may sign in with a link. A project that made this table with the migration that once held it keeps it as it is.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    if tx.schema().has_table("magic_link_sign_ins").await? {
        return Ok(());
    }
    tx.schema()
        .create("magic_link_sign_ins", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").unique();
            table.timestamps();
        })
        .await
}
