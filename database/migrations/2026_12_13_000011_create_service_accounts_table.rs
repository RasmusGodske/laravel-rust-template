use laravel::db::Transaction;

/// A service account has its own principal and no email: it signs in with API tokens.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("service_accounts", |table| {
            table.uuid("id").primary();
            table.string("name");
            table.timestamp("disabled_at").nullable();
            table.timestamps();
        })
        .await
}
