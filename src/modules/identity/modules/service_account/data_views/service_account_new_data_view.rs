use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::role_handlers::web::index;
use crate::modules::identity::modules::service_account::services::on_behalf::ServiceAccountCreationOnBehalfService;
use crate::modules::identity::modules::service_account::views::ServiceAccountNewViewData;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page that makes a service account: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct ServiceAccountNewDataView<'a> {
    actor: &'a Actor,
}

impl<'a> ServiceAccountNewDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> ServiceAccountNewViewData {
        ServiceAccountNewViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                Breadcrumb::link(
                    &TranslationQueryService::text_now(
                        "identity-service-account-service-account-index-data-view-service-accounts",
                        &[],
                    ),
                    &RoutePathQueryService::of(index, ())
                        .unwrap_or_else(|_| "/app/settings/service-accounts".to_owned()),
                ),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "identity-service-account-service-accounts-new-service-account",
                    &[],
                )),
            ],
            create_check: ServiceAccountCreationOnBehalfService::new(self.actor)
                .create_any_check()
                .await,
        }
    }
}
