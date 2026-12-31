use laravel::db::Transaction;

/// The refresh token a provider gave at a person's sign-in, kept (encrypted) so that the provider can be asked from time to time whether the person may still
/// use this service. Part of the OpenID Connect method, and deleted with it.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    if tx.schema().has_table("oidc_refresh_tokens").await? {
        return Ok(());
    }
    tx.schema()
        .create("oidc_refresh_tokens", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("provider");
            table.string("subject");
            table.text("refresh_token_encrypted");
            table.timestamp("checked_at");
            table.timestamps();
            table.unique(["provider", "subject"]);
        })
        .await
}
