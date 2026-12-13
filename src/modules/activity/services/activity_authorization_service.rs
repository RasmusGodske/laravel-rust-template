//! The only place that decides who sees an entry: whoever the subject's own module says may see its subject. Whether anyone
//! is signed in is the route group's job, not this service's.

use crate::modules::activity::data::{ActivityRefusalReason, ActivityRow, SubjectVisibility};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::activity) struct ActivityAuthorizationService;

impl ActivityAuthorizationService {
    pub(in crate::modules::activity) async fn may_view_this_activity(
        actor: &Actor,
        entry: &ActivityRow,
    ) -> ActionCheck {
        for registration in inventory::iter::<SubjectVisibility> {
            if registration.type_key == entry.subject_type {
                return if (registration.can_see)(actor, &entry.subject_id).await {
                    ActionCheck::allowed()
                } else {
                    ActionCheck::refused(ActivityRefusalReason::SubjectHidden)
                };
            }
        }
        // A subject type nobody registered is hidden.
        ActionCheck::refused(ActivityRefusalReason::SubjectHidden)
    }
}
