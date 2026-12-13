use serde::Serialize;
use ts_rs::TS;

/// One user in a list.
#[derive(Clone, Debug, Serialize, TS)]
pub struct UserRow {
    pub id: String,
    pub name: String,
    pub email: String,
    pub is_admin: bool,
    pub disabled: bool,
    pub erased: bool,
}
