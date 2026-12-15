use laravel::model::update;

use crate::modules::support::modules::runtime::modules::protected_data::models::ProtectedDataRotation;

/// Every change to a position: moved on, finished, started over for a new pass.
pub(in crate::modules::support::modules::runtime::modules::protected_data) struct ProtectedDataRotationUpdateService;

impl ProtectedDataRotationUpdateService {
    pub(in crate::modules::support::modules::runtime::modules::protected_data) async fn advance_position(
        mut rotation: ProtectedDataRotation,
        position: Option<String>,
    ) -> laravel::Result<()> {
        match position {
            Some(position) => update!(rotation {
                position: Some(position) as Option<String>
            })
            .await
            .map(|_| ()),
            None => update!(rotation {
                finished_at: Some(laravel::now().into()) as Option<laravel::time::Timestamp>
            })
            .await
            .map(|_| ()),
        }
    }

    /// A finished pass is over: the next run starts again from the beginning.
    pub(in crate::modules::support::modules::runtime::modules::protected_data) async fn start_over(
        mut rotation: ProtectedDataRotation,
    ) -> laravel::Result<()> {
        update!(rotation {
            position: None::<String>,
            finished_at: None::<laravel::time::Timestamp>,
        })
        .await?;
        Ok(())
    }
}
