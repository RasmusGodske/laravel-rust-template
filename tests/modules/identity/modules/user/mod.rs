mod erased_ids;
mod erasure;
mod pages;
mod policy;

use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_users_table_holds_no_password_hash_or_token(_app: Application) -> laravel::Result<()> {
    let found = laravel::db::transaction(async |tx| {
        let mut found = Vec::new();
        for column in [
            "password",
            "password_hash",
            "hash",
            "token",
            "remember_token",
            "secret",
            "api_token",
        ] {
            if tx.schema().has_column("users", column).await? {
                found.push(column);
            }
        }
        Ok::<_, laravel::Error>(found)
    })
    .await?;
    assert!(found.is_empty(), "the users table has secret columns: {found:?}");
    Ok(())
}
