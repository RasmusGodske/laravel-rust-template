use laravel::db::Transaction;

pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("cars", |table| {
            table.uuid("id").primary();
            table.string("name");
            table.string("make");
            table.integer("model_year");
            table.timestamps();
        })
        .await
}
