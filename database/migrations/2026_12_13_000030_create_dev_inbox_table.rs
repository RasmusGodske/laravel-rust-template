use laravel::db::Transaction;

/// What the fake mailer "sent", for the local inbox page and for tests. Only the fake writes it.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("dev_inbox", |table| {
            table.uuid("id").primary();
            table.string("recipient");
            table.string("subject");
            table.text("body");
            table.timestamps();
        })
        .await
}
