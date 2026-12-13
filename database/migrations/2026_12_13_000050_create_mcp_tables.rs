use laravel::db::Transaction;

/// OAuth clients (MCP apps register themselves), single-use authorization codes, and MCP apps:
/// one row per person-and-client connection, with its own identity. Secrets are stored as hashes.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("oauth_clients", |table| {
            table.uuid("id").primary();
            table.string("name");
            table.text("redirect_uris");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("oauth_codes", |table| {
            table.uuid("id").primary();
            table.string("code_hash").unique();
            table.uuid("client_id").index();
            table.uuid("user_id");
            table.text("redirect_uri");
            table.string("code_challenge");
            table.timestamp("expires_at");
            table.timestamp("used_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("mcp_apps", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.uuid("client_id").index();
            table.string("name");
            table.string("access_hash").unique();
            table.timestamp("access_expires_at");
            table.string("refresh_hash").unique();
            table.timestamp("refresh_expires_at");
            table.timestamp("revoked_at").nullable();
            table.timestamp("last_used_at").nullable();
            table.timestamps();
        })
        .await
}
