use laravel::console::{Console, command};

use crate::modules::identity::modules::authentication::modules::sign_in_method::data::RegistrationOutcome;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::RegistrationCreationService;

/// Create the first admin, so an invite-only app can start.
#[command("admin:create")]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) async fn create_admin(
    /// The admin's name.
    name: String,
    /// The admin's email.
    email: String,
    /// A password to sign in with. Without one, sign in by magic link.
    #[arg(long)]
    password: Option<String>,
    console: &mut Console,
) -> laravel::Result<()> {
    match RegistrationCreationService::create_first_admin(&name, &email, password.as_deref()).await? {
        RegistrationOutcome::Created(_) => console.success(format!("Created the admin {email}.")),
        RegistrationOutcome::Refused => console.warn(format!("{email} is taken, or the user could not be created.")),
    }
    Ok(())
}
