use laravel::console::{Console, command};

use crate::modules::support::modules::runtime::modules::protected_data::services::ProtectedDataUpdateService;

/// Re-encrypt every encrypted column with the current key, 200 values at a time. Safe to stop and to run again: it resumes where it
/// stopped, and does nothing when no value uses a previous key.
#[command("protected-data:reencrypt")]
pub(in crate::modules::support::modules::runtime::modules::protected_data) async fn reencrypt(
    /// How many batches to run in this call.
    #[arg(long, default_value_t = 50)]
    batches: u32,
    console: &mut Console,
) -> laravel::Result<()> {
    for _ in 0..batches {
        if !ProtectedDataUpdateService::reencrypt_batch(200).await? {
            console.success("Nothing more to re-encrypt.");
            return Ok(());
        }
    }
    console.info("Stopped after the batches asked for; run it again to go on.");
    Ok(())
}
