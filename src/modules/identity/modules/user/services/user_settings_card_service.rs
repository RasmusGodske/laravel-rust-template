use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::role_handlers::web::index;
use crate::modules::identity::modules::user::services::on_behalf::UserQueryOnBehalfService;
use crate::modules::settings::{
    SettingsAccessFuture, SettingsAccessHook, SettingsCard, SettingsCardFuture, SettingsCardHook,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// The users' card of the settings page: the list of users, for whoever may manage them.
pub(in crate::modules::identity::modules::user) struct UserSettingsCardService;

impl UserSettingsCardService {
    /// Who may open the settings: whoever may manage the users, the administrators.
    fn lets_in(actor: &Actor) -> SettingsAccessFuture<'_> {
        Box::pin(async move {
            UserQueryOnBehalfService::new(actor)
                .manage_actors_check()
                .await
                .is_allowed()
        })
    }

    fn card(actor: &Actor) -> SettingsCardFuture<'_> {
        Box::pin(async move {
            if !UserQueryOnBehalfService::new(actor)
                .manage_actors_check()
                .await
                .is_allowed()
            {
                return None;
            }
            Some(SettingsCard {
                key: "users".to_owned(),
                title: TranslationQueryService::text_now("identity-user-settings-card-users-title", &[]),
                description: TranslationQueryService::text_now("identity-user-settings-card-users-description", &[]),
                icon: "Users".to_owned(),
                href: RoutePathQueryService::of(index, ()).ok()?,
                count: None,
                order: 10,
            })
        })
    }
}

inventory::submit! {
    SettingsCardHook { card: UserSettingsCardService::card }
}

inventory::submit! {
    SettingsAccessHook { may_open: UserSettingsCardService::lets_in }
}
