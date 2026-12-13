use laravel::model::create;

use crate::modules::activity::data::NewActivityEntry;
use crate::modules::activity::events::ActivityEvent;
use crate::modules::activity::models::{ActivityEntry, ActivityRelatedSubject};
use crate::modules::identity::modules::actor::{Actor, Performer, Principal};

/// The one place the activity tables are written. Entries are only ever added.
pub struct ActivityCreationService;

impl ActivityCreationService {
    /// Writes an entry. Call it from the creating, updating or deleting service inside the transaction of the change, so a
    /// rolled-back change leaves no entry.
    pub async fn record<E: ActivityEvent>(actor: &Actor, event: &E) -> laravel::Result<()> {
        let (principal_kind, principal_id) = match actor.principal {
            Principal::User(id) => ("user", Some(id)),
            Principal::ServiceAccount(id) => ("service_account", Some(id)),
            Principal::Anonymous => ("anonymous", None),
        };
        let (performer_kind, performer_id) = match actor.performer {
            Performer::User(id) => ("user", Some(id.to_string())),
            Performer::ServiceAccount(id) => ("service_account", Some(id.to_string())),
            Performer::ApiToken(id) => ("api_token", Some(id.to_string())),
            Performer::McpApp(id) => ("mcp_app", Some(id.to_string())),
            Performer::Anonymous => ("anonymous", None),
        };
        Self::write(principal_kind, principal_id, performer_kind, performer_id, event).await
    }

    /// Writes an entry for work nobody triggered: a job the schedule or the system runs. There is no actor to name, so the entry
    /// has no principal, and its performer is the job, by the name it gives itself.
    pub async fn record_by_schedule<E: ActivityEvent>(job: &'static str, event: &E) -> laravel::Result<()> {
        Self::write("none", None, "schedule", Some(job.to_owned()), event).await
    }

    async fn write<E: ActivityEvent>(
        principal_kind: &str,
        principal_id: Option<laravel::str::Uuid>,
        performer_kind: &str,
        performer_id: Option<String>,
        event: &E,
    ) -> laravel::Result<()> {
        let subject = event.subject();
        let related: Vec<(String, String)> = event
            .related()
            .into_iter()
            .map(|related| (related.type_key.to_owned(), related.id))
            .collect();
        let payload = serde_json::to_string(&event.payload())?;
        Self::add(
            NewActivityEntry {
                principal_kind,
                principal_id,
                performer_kind,
                performer_id,
                event_key: E::KEY,
                subject_type: subject.type_key,
                subject_id: &subject.id,
                description: &event.description(),
                payload: &payload,
            },
            &related,
        )
        .await
    }

    async fn add(entry: NewActivityEntry<'_>, related: &[(String, String)]) -> laravel::Result<()> {
        let saved = create!(ActivityEntry {
            principal_kind: entry.principal_kind,
            principal_id: entry.principal_id,
            performer_kind: entry.performer_kind,
            performer_id: entry.performer_id,
            event_key: entry.event_key,
            subject_type: entry.subject_type,
            subject_id: entry.subject_id,
            description: entry.description,
            payload: entry.payload,
        })
        .await?;
        for (subject_type, subject_id) in related {
            create!(ActivityRelatedSubject {
                entry_id: saved.id,
                subject_type,
                subject_id,
            })
            .await?;
        }
        Ok(())
    }
}
