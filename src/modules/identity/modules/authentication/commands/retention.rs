use laravel::console::{Console, command};

use crate::modules::identity::modules::authentication::jobs::RetentionRun;

/// Blank the IP address and browser info that sessions and the sign-in log keep past the retention period.
#[command("auth:retention")]
pub(in crate::modules::identity::modules::authentication) async fn retention(
    console: &mut Console,
) -> laravel::Result<()> {
    let run = RetentionRun::now(None).await?;
    console.info(format!(
        "Blanked {} sessions and {} sign-in log rows past retention.",
        run.sessions, run.log_rows
    ));
    Ok(())
}
