use crate::modules::identity::modules::actor::Actor;
use crate::modules::web_shell::data::{WebShellKind, WebShellLayout};
use crate::modules::web_shell::modules::admin::WebShellAdminLayoutDataView;
use crate::modules::web_shell::modules::app::WebShellAppLayoutDataView;
use crate::modules::web_shell::modules::mobile::WebShellMobileLayoutDataView;
use crate::modules::web_shell::modules::public::WebShellPublicLayoutDataView;
use crate::modules::web_shell::services::WebShellKindService;

/// The layout data of the shell that frames this request: it asks that shell's own data view, and nothing else.
pub(in crate::modules::web_shell) struct WebShellLayoutDataView<'a> {
    actor: Option<&'a Actor>,
}

impl<'a> WebShellLayoutDataView<'a> {
    pub(in crate::modules::web_shell) fn new(actor: Option<&'a Actor>) -> Self {
        Self { actor }
    }

    /// None for a route no shell frames, and for a signed-in shell reached without a person.
    pub(in crate::modules::web_shell) async fn view(&self) -> laravel::Result<Option<WebShellLayout>> {
        let Some(kind) = WebShellKindService::current() else {
            return Ok(None);
        };
        Ok(match (kind, self.actor) {
            (WebShellKind::Public, _) => Some(WebShellLayout::Public(WebShellPublicLayoutDataView::view())),
            (WebShellKind::Mobile, actor) => Some(WebShellLayout::Mobile(
                WebShellMobileLayoutDataView::new(actor).view().await?,
            )),
            (WebShellKind::App, Some(actor)) => WebShellAppLayoutDataView::new(actor)
                .view()
                .await?
                .map(WebShellLayout::App),
            (WebShellKind::Admin, Some(actor)) => WebShellAdminLayoutDataView::new(actor)
                .view()
                .await?
                .map(WebShellLayout::Admin),
            (WebShellKind::App | WebShellKind::Admin, None) => None,
        })
    }
}
