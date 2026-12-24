use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::role_handlers::web::show;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::on_behalf::SignInSettingQueryOnBehalfService;
use crate::modules::settings::{SettingsCard, SettingsCardFuture, SettingsCardHook};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// The sign-in card of the settings page, for whoever may see how people sign in.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingSettingsCardService;

impl SignInSettingSettingsCardService {
    fn card(actor: &Actor) -> SettingsCardFuture<'_> {
        Box::pin(async move {
            if !SignInSettingQueryOnBehalfService::new(actor)
                .list_any_check()
                .await
                .is_allowed()
            {
                return None;
            }
            Some(SettingsCard {
                key: "sign-in".to_owned(),
                title: TranslationQueryService::text_now("identity-authentication-sign-in-setting-card-title", &[]),
                description: TranslationQueryService::text_now(
                    "identity-authentication-sign-in-setting-card-description",
                    &[],
                ),
                icon: "KeyRound".to_owned(),
                href: RoutePathQueryService::of(show, ()).ok()?,
                count: None,
                order: 25,
            })
        })
    }
}

inventory::submit! {
    SettingsCardHook { card: SignInSettingSettingsCardService::card }
}
