/// How the newest restore point compares with what the project promises.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum BackupVerdict {
    /// Nothing to check on this database.
    NotApplicable,
    /// The database cannot say and the project decided that the provider's own alert watches it.
    LeftToProvider,
    /// Young enough.
    Fresh { age_minutes: i64 },
    /// Older than the project allows.
    Stale { age_minutes: i64, max_minutes: i64 },
    /// There is no restore point at all.
    Missing,
    /// The database cannot say and nobody decided who watches: an error, so it is not forgotten.
    Unwatched,
}

impl BackupVerdict {
    /// What the person who gets the alert reads; none when all is well.
    pub fn problem(&self) -> Option<String> {
        match self {
            Self::NotApplicable | Self::LeftToProvider | Self::Fresh { .. } => None,
            Self::Stale { age_minutes, max_minutes } => Some(format!(
                "the newest restore point is {age_minutes} minutes old; the limit is {max_minutes}. Check the backups at the provider."
            )),
            Self::Missing => Some("the database has no restore point at all. Check that backups and archiving are on.".to_owned()),
            Self::Unwatched => Some(
                "the database cannot say how old its newest restore point is, and nobody decided who watches it: set up the provider's own alert and set BACKUP_MONITORED_BY_PROVIDER=true (docs/deploy.md)."
                    .to_owned(),
            ),
        }
    }
}
