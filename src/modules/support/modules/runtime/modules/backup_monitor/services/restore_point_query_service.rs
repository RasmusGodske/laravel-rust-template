use laravel::db::{self, Driver};

use crate::modules::support::modules::runtime::modules::backup_monitor::data::RestorePoint;

/// Asks the database for its newest restore point. Only Postgres with WAL archiving on can say: `pg_stat_archiver` holds when the last
/// segment was archived, which is how far a restore to any minute reaches. A managed provider that hides the view answers an
/// error or an empty row, and that is "unknown", not "fine".
pub(in crate::modules::support::modules::runtime::modules::backup_monitor) struct RestorePointQueryService;

impl RestorePointQueryService {
    pub(in crate::modules::support::modules::runtime::modules::backup_monitor) async fn newest()
    -> laravel::Result<RestorePoint> {
        let connection = db::default_connection()?;
        if !matches!(connection.driver(), Driver::Postgres) {
            return Ok(RestorePoint::NotApplicable);
        }
        let seen = db::query!(
            connection,
            "SELECT COALESCE(EXTRACT(EPOCH FROM last_archived_time)::bigint, 0)::bigint FROM pg_stat_archiver"
        )
        .scalar::<i64>()
        .await;
        Ok(match seen {
            Ok(Some(seconds)) if seconds > 0 => RestorePoint::At(seconds),
            // Archiving is on but nothing was archived yet, or the view is empty: there is no restore point to speak of.
            Ok(_) => RestorePoint::At(0),
            Err(_) => RestorePoint::Unknown,
        })
    }
}
