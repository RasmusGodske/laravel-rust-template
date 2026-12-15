use laravel::console::{Console, command};

use crate::modules::support::modules::runtime::modules::protected_data::services::ProtectedDataQueryService;

/// Say how many encrypted values still use a previous key. Fails while any does: an old key is retired only when this passes.
#[command("protected-data:status")]
pub(in crate::modules::support::modules::runtime::modules::protected_data) async fn status(
    console: &mut Console,
) -> laravel::Result<()> {
    let mut remaining = 0;
    for column in ProtectedDataQueryService::status().await? {
        console.info(format!(
            "{}: {} on a previous key",
            column.name, column.count_on_previous_key
        ));
        remaining += column.count_on_previous_key;
    }
    if remaining > 0 {
        return Err(laravel::abort_with(500, "values still use a previous key: keep it"));
    }
    console.success("No value uses a previous key: it can be retired.");
    Ok(())
}
