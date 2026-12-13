use laravel::db::Transaction;

/// The activity log is append-only and holds ids, never names or emails.
pub async fn migrate(tx: &mut Transaction<'_>) -> laravel::Result<()> {
    tx.schema()
        .create("activity_entries", |table| {
            table.uuid("id").primary();
            table.string("principal_kind");
            table.uuid("principal_id").nullable();
            table.string("performer_kind");
            table.string("performer_id").nullable();
            table.string("event_key").index();
            table.string("subject_type");
            table.string("subject_id");
            table.string("description");
            table.text("payload");
            table.timestamps();
            table.index(["subject_type", "subject_id"]);
        })
        .await?;

    // Entries about an entity as a related subject, so "everything about X" finds them.
    tx.schema()
        .create("activity_related_subjects", |table| {
            table.uuid("id").primary();
            table.uuid("entry_id").index();
            table.string("subject_type");
            table.string("subject_id");
            table.timestamps();
            table.index(["subject_type", "subject_id"]);
        })
        .await
}
