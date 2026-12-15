use laravel::console::{Console, command};

use crate::modules::identity::modules::authentication::modules::factor::services::FactorResetUpdateService;
use crate::modules::identity::modules::user::UserIdentityService;

/// Reset a person's two-factor from the server: the way back in for the last admin, who has nobody to ask. Only someone with
/// server access can run it. It retires every factor, ends their sessions and tells them by email.
#[command("factors:reset")]
pub(in crate::modules::identity::modules::authentication::modules::factor) async fn reset_factors(
    /// The person's email.
    email: String,
    console: &mut Console,
) -> laravel::Result<()> {
    let Some(identity) = UserIdentityService::find_by_email(&email).await? else {
        console.warn(format!("Nobody has the email {email}."));
        return Ok(());
    };
    let outcome = FactorResetUpdateService::reset(None, identity.id, &[], None).await?;
    console.success(format!(
        "Reset {} factor(s) of {email}; they are signed out everywhere and set up again at their next sign-in.",
        outcome.retired
    ));
    Ok(())
}
