use laravel::str::Uuid;

use crate::modules::activity::data::ActivityRow;
use crate::modules::activity::events::SubjectRef;
use crate::modules::activity::services::{ActivityAuthorizationService, ActivityQueryService};
use crate::modules::identity::modules::actor::Actor;

/// Reading entries for an actor: each entry is shown only when the authorization service says the actor may see its subject.
pub struct ActivityQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> ActivityQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Everything about an entity, as subject or related subject, newest first, that the reader may see.
    pub async fn about(&self, subject: &SubjectRef) -> laravel::Result<Vec<ActivityRow>> {
        self.visible(ActivityQueryService::about(subject).await?).await
    }

    /// Everything an actor did, as principal or performer (a user id, a token id, a job name), that the reader may see.
    pub async fn done_by(&self, who: Uuid) -> laravel::Result<Vec<ActivityRow>> {
        self.visible(ActivityQueryService::done_by(who).await?).await
    }

    /// Everything a performer did, by the performer's id as text: a token id, or a job's name.
    pub async fn done_by_performer(&self, performer_id: &str) -> laravel::Result<Vec<ActivityRow>> {
        self.visible(ActivityQueryService::done_by_performer(performer_id).await?)
            .await
    }

    async fn visible(&self, entries: Vec<ActivityRow>) -> laravel::Result<Vec<ActivityRow>> {
        let mut rows = Vec::new();
        for entry in entries {
            if ActivityAuthorizationService::may_view_this_activity(self.actor, &entry)
                .await
                .is_allowed()
            {
                rows.push(entry);
            }
        }
        Ok(rows)
    }
}
