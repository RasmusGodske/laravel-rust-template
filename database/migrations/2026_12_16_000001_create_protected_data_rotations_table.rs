use laravel::db::Transaction;

/// Where the re-encryption of each encrypted column got to. It holds no value, only a column name and an id to resume after.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("protected_data_rotations", |table| {
            table.uuid("id").primary();
            table.string("column_name").unique();
            table.string("position").nullable();
            table.timestamp("finished_at").nullable();
            table.timestamps();
        })
        .await
}
