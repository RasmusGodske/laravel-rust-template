use laravel::db::Transaction;

/// A user holds who someone is and nothing to prove it: no password, hash or token column.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("users", |table| {
            table.uuid("id").primary();
            table.string("name");
            table.string("email").unique();
            table.boolean("is_admin").default(false);
            table.timestamp("disabled_at").nullable();
            table.timestamp("erased_at").nullable();
            table.timestamps();
        })
        .await
}
