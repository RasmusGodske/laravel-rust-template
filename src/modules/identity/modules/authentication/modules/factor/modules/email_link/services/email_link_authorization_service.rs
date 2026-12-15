//! Who may use email links as a factor: only a person.

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::data::EmailLinkRefusalReason;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_link) struct EmailLinkAuthorizationService;

impl EmailLinkAuthorizationService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_link) fn may_use_any_email_link(
        actor: &Actor,
    ) -> ActionCheck {
        if actor.user_id().is_some() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(EmailLinkRefusalReason::PersonOnly)
        }
    }
}
