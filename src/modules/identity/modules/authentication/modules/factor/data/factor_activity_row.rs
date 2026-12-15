use serde::Serialize;
use ts_rs::TS;

/// One line of recent security activity: a factor used, a failed attempt, a factor added, removed or reset.
#[derive(Clone, Debug, Serialize, TS)]
pub struct FactorActivityRow {
    pub at: String,
    /// What happened: `used`, `failed`, `added`, `renamed`, `retired` or `reset`.
    pub what: String,
    pub kind: String,
    /// Who did it when it was someone else (an admin resetting the factor).
    pub by_someone_else: bool,
}
