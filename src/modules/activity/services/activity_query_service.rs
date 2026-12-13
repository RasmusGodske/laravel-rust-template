use laravel::str::Uuid;

use crate::modules::activity::data::ActivityRow;
use crate::modules::activity::events::SubjectRef;
use crate::modules::activity::models::{ActivityEntry, ActivityRelatedSubject};

/// Reads entries, newest first. It does not care who asks.
pub(in crate::modules::activity) struct ActivityQueryService;

impl ActivityQueryService {
    /// Everything about an entity, as subject or related subject.
    pub(in crate::modules::activity) async fn about(subject: &SubjectRef) -> laravel::Result<Vec<ActivityRow>> {
        let related: Vec<Uuid> = ActivityRelatedSubject::query()
            .filter(
                ActivityRelatedSubject::subject_type.eq(subject.type_key)
                    & ActivityRelatedSubject::subject_id.eq(&subject.id),
            )
            .get()
            .await?
            .into_iter()
            .map(|row| row.entry_id)
            .collect();
        let mut entries = ActivityEntry::query()
            .filter(ActivityEntry::subject_type.eq(subject.type_key) & ActivityEntry::subject_id.eq(&subject.id))
            .get()
            .await?;
        if !related.is_empty() {
            entries.extend(
                ActivityEntry::query()
                    .filter(ActivityEntry::id.is_in(related))
                    .get()
                    .await?,
            );
        }
        Ok(Self::newest_first(entries))
    }

    /// Everything an actor did, as principal or performer (a user id, a token id, a job name).
    pub(in crate::modules::activity) async fn done_by(who: Uuid) -> laravel::Result<Vec<ActivityRow>> {
        let entries = ActivityEntry::query()
            .filter(ActivityEntry::principal_id.eq(who) | ActivityEntry::performer_id.eq(who.to_string()))
            .get()
            .await?;
        Ok(Self::newest_first(entries))
    }

    /// Everything a performer did, by the performer's id as text: a token id, or a job's name.
    pub(in crate::modules::activity) async fn done_by_performer(
        performer_id: &str,
    ) -> laravel::Result<Vec<ActivityRow>> {
        let entries = ActivityEntry::query()
            .filter(ActivityEntry::performer_id.eq(performer_id))
            .get()
            .await?;
        Ok(Self::newest_first(entries))
    }

    fn newest_first(mut entries: Vec<ActivityEntry>) -> Vec<ActivityRow> {
        entries.sort_by(|a, b| b.created_at.cmp(&a.created_at).then_with(|| b.id.cmp(&a.id)));
        entries.dedup_by(|a, b| a.id == b.id);
        entries.iter().map(ActivityRow::from_model).collect()
    }
}
