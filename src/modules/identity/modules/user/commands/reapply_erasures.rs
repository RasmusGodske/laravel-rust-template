use laravel::console::{Console, command};

use crate::modules::identity::modules::user::services::UserAdministratorResolutionService;
use crate::modules::identity::modules::user::services::on_behalf::UserDeletionOnBehalfService;

/// After a restore from a backup: erase again everyone on the list of people erased on request (`ERASED_USER_IDS_FILE`) whom the
/// restored database has back. Run it as the first thing after a restore, before the app takes traffic, naming the administrator who runs it.
#[command("users:reapply-erasures")]
pub(in crate::modules::identity::modules::user) async fn reapply_erasures(
    /// The email of the administrator who runs the restore: the erasure steps (ending sessions, tokens and apps) run as them.
    as_administrator: String,
    console: &mut Console,
) -> laravel::Result<()> {
    let Some(actor) = UserAdministratorResolutionService::by_email(&as_administrator).await? else {
        console.warn("Nobody has that email: name the administrator who runs the restore.");
        return Ok(());
    };
    let count = UserDeletionOnBehalfService::new(&actor).reapply_erasures().await?;
    console.success(format!("Erased {count} person(s) again."));
    Ok(())
}
