use crate::modules::support::modules::runtime::modules::protected_data::data::{
    ProtectedColumn, ProtectedColumnStatus,
};

/// What is encrypted, and how much of it is still on a previous key. It does not care who asks.
pub struct ProtectedDataQueryService;

impl ProtectedDataQueryService {
    /// One line per registered column. A previous key may be retired when every count is 0.
    pub async fn column_statuses() -> laravel::Result<Vec<ProtectedColumnStatus>> {
        let mut columns: Vec<_> = inventory::iter::<ProtectedColumn>.into_iter().collect();
        columns.sort_by_key(|column| column.name);
        let mut statuses = Vec::new();
        for column in columns {
            statuses.push(ProtectedColumnStatus {
                name: column.name,
                count_on_previous_key: (column.count_on_previous_key)().await?,
            });
        }
        Ok(statuses)
    }
}
