use laravel::db::Transaction;

/// A token holds only the hash of its secret: the secret itself is shown once, when the token is made.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("api_tokens", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").nullable().index();
            table.uuid("service_account_id").nullable().index();
            table.string("name");
            table.string("token_hash").unique();
            table.timestamp("expires_at");
            table.timestamp("revoked_at").nullable();
            table.timestamp("last_used_at").nullable();
            table.timestamps();
        })
        .await
}
