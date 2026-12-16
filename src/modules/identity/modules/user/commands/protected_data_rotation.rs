use laravel::console::{Console, command};

use crate::modules::identity::modules::user::services::UserAdministratorResolutionService;
use crate::modules::identity::modules::user::services::on_behalf::{
    ProtectedDataQueryOnBehalfService, ProtectedDataUpdateOnBehalfService,
};

/// Re-encrypt every encrypted column with the current key, 200 values at a time, naming the administrator who runs it. Safe to stop
/// and to run again: it resumes where it stopped, and does nothing when no value uses a previous key.
#[command("protected-data:reencrypt")]
pub(in crate::modules::identity::modules::user) async fn reencrypt(
    /// The email of the administrator who runs it.
    as_administrator: String,
    /// How many batches to run in this call.
    #[arg(long, default_value_t = 50)]
    batch_count: u32,
    console: &mut Console,
) -> laravel::Result<()> {
    let Some(actor) = UserAdministratorResolutionService::by_email(&as_administrator).await? else {
        console.warn("Nobody has that email: name the administrator who runs this.");
        return Ok(());
    };
    if ProtectedDataUpdateOnBehalfService::new(&actor)
        .reencrypt(batch_count)
        .await?
    {
        console.info("Stopped after the batches asked for; run it again to go on.");
    } else {
        console.success("Nothing more to re-encrypt.");
    }
    Ok(())
}

/// Say how many encrypted values still use a previous key. Fails while any does: an old key is retired only when this passes.
#[command("protected-data:status")]
pub(in crate::modules::identity::modules::user) async fn status(
    /// The email of the administrator who asks.
    as_administrator: String,
    console: &mut Console,
) -> laravel::Result<()> {
    let Some(actor) = UserAdministratorResolutionService::by_email(&as_administrator).await? else {
        console.warn("Nobody has that email: name the administrator who asks.");
        return Ok(());
    };
    let mut remaining_count = 0;
    for column in ProtectedDataQueryOnBehalfService::new(&actor).column_statuses().await? {
        console.info(format!(
            "{}: {} on a previous key",
            column.name, column.count_on_previous_key
        ));
        remaining_count += column.count_on_previous_key;
    }
    if remaining_count > 0 {
        return Err(laravel::abort_with(
            500,
            "values still use a previous key: keep that key, run protected-data:reencrypt and ask again",
        ));
    }
    console.success("No value uses a previous key: it can be retired.");
    Ok(())
}
