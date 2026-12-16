/// What the database can say about its newest restore point.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum RestorePoint {
    /// The database is one nobody backs up this way (the SQLite of development and tests).
    NotApplicable,
    /// The database cannot say (no archiving visible, or a provider hides it).
    Unknown,
    /// The newest restore point, as seconds since the Unix epoch; 0 when there is none yet.
    At(i64),
}
