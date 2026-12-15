use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::web_shell::modules::mobile::services::AppLinkQueryService;

/// What this site says to the stores, for an actor. A store has no sign-in: anyone may read it, so nothing is authorized.
pub(in crate::modules::web_shell::modules::mobile) struct AppLinkQueryOnBehalfService<'a> {
    _actor: &'a Actor,
}

impl<'a> AppLinkQueryOnBehalfService<'a> {
    pub(in crate::modules::web_shell::modules::mobile) fn new(actor: &'a Actor) -> Self {
        Self { _actor: actor }
    }

    /// Android's asset links, or none where no app is set.
    pub(in crate::modules::web_shell::modules::mobile) fn asset_links(&self) -> Option<Value> {
        AppLinkQueryService::asset_links()
    }

    /// Apple's app-site association, or none where no app is set.
    pub(in crate::modules::web_shell::modules::mobile) fn apple_app_site_association(
        &self,
    ) -> laravel::Result<Option<Value>> {
        AppLinkQueryService::apple_app_site_association()
    }
}
