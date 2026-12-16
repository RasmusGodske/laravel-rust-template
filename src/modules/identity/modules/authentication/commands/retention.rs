use laravel::console::{Console, command};

use crate::modules::identity::modules::authentication::services::on_behalf::AuthenticationRetentionUpdateOnBehalfService;
use crate::modules::identity::modules::user::UserAdministratorResolutionService;

/// Blank the IP address and browser info that sessions and the sign-in log keep past the retention period, naming the administrator
/// who runs it. (The schedule runs it by itself.)
#[command("auth:retention")]
pub(in crate::modules::identity::modules::authentication) async fn retention(
    /// The email of the administrator who runs it.
    as_administrator: String,
    console: &mut Console,
) -> laravel::Result<()> {
    let Some(actor) = UserAdministratorResolutionService::by_email(&as_administrator).await? else {
        console.warn("Nobody has that email: name the administrator who runs this.");
        return Ok(());
    };
    let run = AuthenticationRetentionUpdateOnBehalfService::new(&actor).run().await?;
    console.info(format!(
        "Blanked {} sessions and {} sign-in log rows past retention; deleted {} old records.",
        run.session_count, run.log_row_count, run.deleted_count
    ));
    Ok(())
}
