use laravel::db::Transaction;

/// Sessions, the sign-in log, and one table per sign-in method, each pointing at the user.
/// No table here holds a name or an email: records point at a user by id.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // One row per signed-in device. The cookie holds the row's id, and every request checks the row is live.
    tx.schema()
        .create("user_sessions", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("method");
            table.string("ip_address").length(45).nullable();
            table.text("user_agent").nullable();
            table.timestamp("last_seen_at");
            table.timestamp("revoked_at").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("sign_in_log", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").nullable().index();
            table.string("method");
            table.string("outcome");
            table.string("ip_address").length(45).nullable();
            table.text("user_agent").nullable();
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("password_sign_ins", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").unique();
            table.string("password_hash");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("magic_link_sign_ins", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").unique();
            table.timestamps();
        })
        .await?;

    // Magic and reset links: single-use, short-lived, stored as a hash.
    tx.schema()
        .create("link_tokens", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("purpose");
            table.string("token_hash").unique();
            table.timestamp("expires_at");
            table.timestamp("used_at").nullable();
            table.timestamps();
        })
        .await?;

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
