use super::{
    ProtectedDataRotationCreationService, ProtectedDataRotationQueryService, ProtectedDataRotationUpdateService,
};
use crate::modules::support::modules::runtime::modules::protected_data::data::ProtectedColumn;

/// Re-encrypting with the current key, a batch at a time. Stopping between batches loses nothing: the position is stored.
pub struct ProtectedDataUpdateService;

/// How many values one batch moves.
const BATCH_SIZE: usize = 200;

impl ProtectedDataUpdateService {
    /// Up to `batch_count` batches. Answers whether more is left (false: every column is on the current key).
    pub async fn reencrypt_batches(batch_count: u32) -> laravel::Result<bool> {
        for _ in 0..batch_count {
            if !Self::reencrypt_batch(BATCH_SIZE).await? {
                return Ok(false);
            }
        }
        Ok(true)
    }

    /// One batch of every registered column. Answers whether any column has more to do.
    pub async fn reencrypt_batch(limit: usize) -> laravel::Result<bool> {
        let mut more = false;
        let mut columns: Vec<_> = inventory::iter::<ProtectedColumn>.into_iter().collect();
        columns.sort_by_key(|column| column.name);
        for column in columns {
            let rotation = match ProtectedDataRotationQueryService::of_column(column.name).await? {
                Some(rotation) => rotation,
                None => ProtectedDataRotationCreationService::start(column.name).await?,
            };
            // A finished pass is over; a column with values on a previous key starts a new one.
            let rotation = if rotation.finished_at.is_some() {
                if (column.count_on_previous_key)().await? == 0 {
                    continue;
                }
                ProtectedDataRotationUpdateService::start_over(rotation).await?;
                ProtectedDataRotationQueryService::of_column(column.name)
                    .await?
                    .expect("the rotation was just read")
            } else {
                rotation
            };
            let next = (column.reencrypt_from)(rotation.position.clone(), limit).await?;
            more |= next.is_some();
            ProtectedDataRotationUpdateService::advance_position(rotation, next).await?;
        }
        Ok(more)
    }
}
