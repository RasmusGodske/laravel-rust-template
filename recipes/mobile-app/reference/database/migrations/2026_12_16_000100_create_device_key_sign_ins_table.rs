use laravel::db::Transaction;

/// A phone holds only the hashes of its key and of the key before it: the key itself is shown once, when it is made.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("device_key_sign_ins", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("label");
            table.string("platform");
            table.string("key_hash").unique();
            table.string("previous_key_hash").nullable().index();
            table.text("push_token").nullable();
            table.timestamp("expires_at");
            table.timestamp("revoked_at").nullable();
            table.timestamp("last_used_at").nullable();
            table.timestamps();
        })
        .await
}
