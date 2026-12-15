use laravel::db::Transaction;

/// The sign-in attempt, the factors a person set up, every use of one, and each factor kind's own details.
/// No table here holds a name or an email: records point at a user by id. Secrets are stored encrypted, codes and tokens only as a hash.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    // What a session proved, so a page can tell one factor from two.
    tx.schema()
        .alter("user_sessions", |table| {
            table.string("proven").default("");
            table.integer("factors_proven").default(1);
        })
        .await?;

    // A sign-in method proved who someone is; the attempt grants no access until every step that applies is done.
    tx.schema()
        .create("sign_in_attempts", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("method");
            table.integer("factors_proven");
            table.string("completed_steps").default("");
            table.string("ip_address").length(45).nullable();
            table.text("user_agent").nullable();
            table.timestamp("expires_at");
            table.timestamp("completed_at").nullable();
            table.timestamps();
        })
        .await?;

    // One row per factor a person set up. Users only: a service account never has one. Retired, never deleted, so history stays.
    tx.schema()
        .create("factors", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("kind");
            table.string("name");
            table.timestamp("last_used_at").nullable();
            table.timestamp("retired_at").nullable();
            table.timestamps();
        })
        .await?;

    // Every use and every failed attempt, whatever the kind: "verified in the last five minutes?" and "too many failures?" are one query.
    tx.schema()
        .create("factor_uses", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.uuid("factor_id").nullable().index();
            table.string("kind");
            table.string("outcome");
            table.uuid("sign_in_attempt_id").nullable().index();
            table.uuid("user_session_id").nullable().index();
            table.string("ip_address").length(45).nullable();
            table.timestamps();
        })
        .await?;

    // What happened to the set of factors: added, renamed, retired, reset by an admin (and by whom).
    tx.schema()
        .create("factor_changes", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.uuid("factor_id").nullable().index();
            table.string("kind");
            table.string("change");
            table.uuid("changed_by_user_id").nullable();
            table.timestamps();
        })
        .await?;

    // Email codes: the code is stored as a hash, tried a few times, used once.
    tx.schema()
        .create("email_code_challenges", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            table.string("purpose");
            table.string("code_hash");
            table.integer("wrong_tries");
            table.timestamp("expires_at");
            table.timestamp("used_at").nullable();
            table.timestamps();
        })
        .await?;

    // Authenticator app: the shared secret is read back to check a code, so it is stored encrypted.
    tx.schema()
        .create("authenticator_secrets", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").index();
            // Empty until the person confirms with a first valid code.
            table.uuid("factor_id").nullable().unique();
            // Cleared when the factor is retired: the secret is useless then.
            table.text("secret_encrypted");
            table.big_integer("last_used_step").nullable();
            table.boolean("confirmed").default(false);
            table.timestamps();
        })
        .await?;

    // Passkeys: the public key and credential id, and the one-time challenge of a ceremony.
    tx.schema()
        .create("passkey_credentials", |table| {
            table.uuid("id").primary();
            table.uuid("factor_id").unique();
            table.string("credential_id").unique();
            table.text("public_key");
            table.big_integer("sign_count");
            table.timestamps();
        })
        .await?;

    tx.schema()
        .create("passkey_challenges", |table| {
            table.uuid("id").primary();
            table.uuid("user_id").nullable().index();
            table.string("purpose");
            table.string("challenge").unique();
            table.timestamp("expires_at");
            table.timestamp("used_at").nullable();
            table.timestamps();
        })
        .await
}
