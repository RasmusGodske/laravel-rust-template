use laravel::db::Transaction;

/// The OpenID Connect method: which provider and which subject a user signs in as. A project that made this table with the migration that once held it keeps it as it is.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    if tx.schema().has_table("oidc_sign_ins").await? {
        return Ok(());
    }
    tx.schema()
        .create("oidc_sign_ins", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("provider");
            table.string("subject");
            table.timestamps();
            table.unique(["provider", "subject"]);
        })
        .await
}
