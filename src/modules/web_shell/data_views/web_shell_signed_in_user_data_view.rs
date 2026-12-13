use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::web_shell::data::WebShellSignedInUser;

/// The person in a shell's user menu, for the actor of the request. The shells that need a signed-in person share it.
pub struct WebShellSignedInUserDataView<'a> {
    actor: &'a Actor,
}

impl<'a> WebShellSignedInUserDataView<'a> {
    #[must_use]
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// None for an actor that is no user (anonymous, or a service account).
    pub async fn view(&self) -> laravel::Result<Option<WebShellSignedInUser>> {
        let menu = UserQueryOnBehalfService::new(self.actor).menu().await?;
        Ok(menu.map(|menu| WebShellSignedInUser {
            name: menu.name,
            email: menu.email,
            shows_admin: menu.shows_admin,
        }))
    }
}
