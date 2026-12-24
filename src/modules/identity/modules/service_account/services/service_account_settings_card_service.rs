use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::service_account::role_handlers::web::index;
use crate::modules::identity::modules::service_account::services::on_behalf::ServiceAccountCreationOnBehalfService;
use crate::modules::settings::{SettingsCard, SettingsCardFuture, SettingsCardHook};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// The service accounts' card of the settings page: the list of them, for whoever may manage them.
pub(in crate::modules::identity::modules::service_account) struct ServiceAccountSettingsCardService;

impl ServiceAccountSettingsCardService {
    fn card(actor: &Actor) -> SettingsCardFuture<'_> {
        Box::pin(async move {
            if !ServiceAccountCreationOnBehalfService::new(actor)
                .create_any_check()
                .await
                .is_allowed()
            {
                return None;
            }
            Some(SettingsCard {
                key: "service-accounts".to_owned(),
                title: TranslationQueryService::text_now("identity-service-account-settings-card-title", &[]),
                description: TranslationQueryService::text_now(
                    "identity-service-account-settings-card-description",
                    &[],
                ),
                icon: "Bot".to_owned(),
                href: RoutePathQueryService::of(index, ()).ok()?,
                count: None,
                order: 20,
            })
        })
    }
}

inventory::submit! {
    SettingsCardHook { card: ServiceAccountSettingsCardService::card }
}
