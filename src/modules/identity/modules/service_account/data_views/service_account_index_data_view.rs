use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::data::ServiceAccountError;
use crate::modules::identity::modules::service_account::services::on_behalf::{
    ServiceAccountCreationOnBehalfService, ServiceAccountQueryOnBehalfService,
};
use crate::modules::identity::modules::service_account::views::ServiceAccountIndexViewData;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The admin list of service accounts: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct ServiceAccountIndexDataView<'a> {
    actor: &'a Actor,
}

impl<'a> ServiceAccountIndexDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// `new_secret` is the secret of a token just made, shown once.
    pub async fn view(&self, new_secret: Option<String>) -> Result<ServiceAccountIndexViewData, ServiceAccountError> {
        Ok(ServiceAccountIndexViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "identity-service-account-service-account-index-data-view-service-accounts",
                    &[],
                )),
            ],
            accounts: ServiceAccountQueryOnBehalfService::new(self.actor).rows().await?,
            create_check: ServiceAccountCreationOnBehalfService::new(self.actor)
                .create_any_check()
                .await,
            new_secret,
        })
    }
}
