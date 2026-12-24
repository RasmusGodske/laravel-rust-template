use laravel::db::Transaction;

/// The OpenID Connect providers an administrator added, one row each, the client secret kept encrypted. A provider the deployment sets is not a row.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("oidc_providers", |table| {
            table.uuid("id").primary();
            table.string("key").unique();
            table.string("label");
            table.string("issuer");
            table.string("client_id");
            table.text("client_secret_encrypted").default("");
            table.string("groups_claim").default("groups");
            table.string("admin_group").default("");
            table.boolean("active").default(true);
            table.timestamps();
        })
        .await
}
