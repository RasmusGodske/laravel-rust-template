use laravel::console::{Console, command};

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::UserQueryService;
use crate::modules::identity::modules::user::services::on_behalf::UserDeletionOnBehalfService;

/// After a restore from a backup: erase again everyone on the list of people erased on request (`ERASED_USER_IDS_FILE`) whom the
/// restored database has back. Run it as the first thing after a restore, before the app takes traffic.
#[command("users:reapply-erasures")]
pub(in crate::modules::identity::modules::user) async fn reapply_erasures(
    console: &mut Console,
) -> laravel::Result<()> {
    let admins = UserQueryService::active_admins().await?;
    let Some(admin) = admins.first() else {
        console.warn("The database has no active admin to run the erasure steps as: create one with admin:create, then run this again.");
        return Ok(());
    };
    let count = UserDeletionOnBehalfService::new(&Actor::user(admin.id))
        .reapply_erasures()
        .await?;
    console.success(format!("Erased {count} person(s) again."));
    Ok(())
}
