use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::on_behalf::UserQueryOnBehalfService;
use crate::modules::settings::{SettingsAccessFuture, SettingsAccessHook};

/// Who may open the settings page at all: whoever may manage the users, the administrators. The settings module asks this through a registered answer, so
/// it knows no roles.
pub(in crate::modules::identity::modules::user) struct UserSettingsAccessService;

impl UserSettingsAccessService {
    fn may_open(actor: &Actor) -> SettingsAccessFuture<'_> {
        Box::pin(async move {
            UserQueryOnBehalfService::new(actor)
                .manage_actors_check()
                .await
                .is_allowed()
        })
    }
}

inventory::submit! {
    SettingsAccessHook { may_open: UserSettingsAccessService::may_open }
}
