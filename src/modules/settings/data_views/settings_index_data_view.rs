use crate::modules::identity::modules::actor::Actor;
use crate::modules::settings::data::SettingsError;
use crate::modules::settings::services::on_behalf::SettingsQueryOnBehalfService;
use crate::modules::settings::views::SettingsIndexViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The settings page: it composes the on-behalf services' answers and decides nothing about who may see what.
pub(in crate::modules::settings) struct SettingsIndexDataView<'a> {
    actor: &'a Actor,
}

impl<'a> SettingsIndexDataView<'a> {
    pub(in crate::modules::settings) fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub(in crate::modules::settings) async fn view(&self) -> Result<SettingsIndexViewData, SettingsError> {
        Ok(SettingsIndexViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "settings-index-settings",
                &[],
            ))],
            cards: SettingsQueryOnBehalfService::new(self.actor).cards().await?,
        })
    }
}
