use crate::modules::identity::modules::actor::Actor;
use crate::modules::web_shell::WebShellSignedInUserDataView;
use crate::modules::web_shell::modules::mobile::config::WebShellMobileNavigation;
use crate::modules::web_shell::modules::mobile::data::WebShellMobileLayout;

/// The layout data of a phone page: the app's name, the tabs and, when someone is signed in, their menu.
pub struct WebShellMobileLayoutDataView<'a> {
    actor: Option<&'a Actor>,
}

impl<'a> WebShellMobileLayoutDataView<'a> {
    pub fn new(actor: Option<&'a Actor>) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> laravel::Result<WebShellMobileLayout> {
        let signed_in_as = match self.actor {
            Some(actor) => WebShellSignedInUserDataView::new(actor).view().await?,
            None => None,
        };
        Ok(WebShellMobileLayout {
            app_name: laravel::config().app.name.clone(),
            tabs: WebShellMobileNavigation::tabs()?,
            signed_in_as,
        })
    }
}
