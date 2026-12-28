use laravel::db::Transaction;

/// The email domains a provider owns: an address on one goes straight to it. Comma separated, lowercase; empty for none. Part of the OpenID Connect method, and
/// deleted with it.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .alter("oidc_providers", |table| {
            table.text("email_domains").default("");
        })
        .await
}
