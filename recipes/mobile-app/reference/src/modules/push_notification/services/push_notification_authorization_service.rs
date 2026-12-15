use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::UserQueryOnBehalfService;
use crate::modules::push_notification::data::PushNotificationRefusalReason;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::push_notification) struct PushNotificationAuthorizationService;

impl PushNotificationAuthorizationService {
    /// A person may send a push to their own phones; admins to anyone's.
    pub(in crate::modules::push_notification) async fn may_send_this_push_notification(
        actor: &Actor,
        recipient: &Uuid,
    ) -> ActionCheck {
        if actor.user_id() == Some(*recipient)
            || UserQueryOnBehalfService::new(actor)
                .manage_actors_check()
                .await
                .is_allowed()
        {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(PushNotificationRefusalReason::NotYouOrAdmin)
        }
    }
}
