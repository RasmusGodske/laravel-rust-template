use crate::modules::identity::modules::actor::Actor;
use crate::modules::web_shell::WebShellSignedInUserDataView;
use crate::modules::web_shell::modules::admin::config::WebShellAdminNavigation;
use crate::modules::web_shell::modules::admin::data::WebShellAdminLayout;

/// The layout data of an admin page: the app's name, this shell's navigation and the person's menu.
pub struct WebShellAdminLayoutDataView<'a> {
    actor: &'a Actor,
}

impl<'a> WebShellAdminLayoutDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// None when the actor is no person with a menu, which a route behind the sign-in check never meets.
    pub async fn view(&self) -> laravel::Result<Option<WebShellAdminLayout>> {
        let Some(signed_in_as) = WebShellSignedInUserDataView::new(self.actor).view().await? else {
            return Ok(None);
        };
        Ok(Some(WebShellAdminLayout {
            app_name: laravel::config().app.name.clone(),
            navigation: WebShellAdminNavigation::entries()?,
            signed_in_as,
        }))
    }
}
