use crate::modules::identity::modules::actor::Actor;
use crate::modules::settings::SettingsQueryOnBehalfService;
use crate::modules::web_shell::WebShellSignedInUserDataView;
use crate::modules::web_shell::modules::app::config::WebShellAppNavigation;
use crate::modules::web_shell::modules::app::data::WebShellAppLayout;

/// The layout data of a app page: the app's name, this shell's navigation and the person's menu.
pub struct WebShellAppLayoutDataView<'a> {
    actor: &'a Actor,
}

impl<'a> WebShellAppLayoutDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// None when the actor is no person with a menu, which a route behind the sign-in check never meets.
    pub async fn view(&self) -> laravel::Result<Option<WebShellAppLayout>> {
        let Some(signed_in_as) = WebShellSignedInUserDataView::new(self.actor).view().await? else {
            return Ok(None);
        };
        Ok(Some(WebShellAppLayout {
            app_name: laravel::config().app.name.clone(),
            navigation: WebShellAppNavigation::entries(
                SettingsQueryOnBehalfService::new(self.actor)
                    .list_any_check()
                    .await
                    .is_allowed(),
            )?,
            signed_in_as,
        }))
    }
}
