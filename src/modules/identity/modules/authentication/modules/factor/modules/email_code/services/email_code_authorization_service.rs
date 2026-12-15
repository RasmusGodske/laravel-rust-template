//! Who may use email codes: only a person.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodeRefusalReason;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) struct EmailCodeAuthorizationService;

impl EmailCodeAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) fn may_use_any_email_code(
        actor: &Actor,
    ) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(EmailCodeRefusalReason::PersonOnly)
        }
    }
}
