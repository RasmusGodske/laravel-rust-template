use laravel::model::create;

use crate::modules::support::modules::runtime::modules::protected_data::models::ProtectedDataRotation;

/// The one place a rotation position is made.
pub(in crate::modules::support::modules::runtime::modules::protected_data) struct ProtectedDataRotationCreationService;

impl ProtectedDataRotationCreationService {
    pub(in crate::modules::support::modules::runtime::modules::protected_data) async fn start(
        name: &str,
    ) -> laravel::Result<ProtectedDataRotation> {
        let column_name = name;
        create!(ProtectedDataRotation { column_name }).await
    }
}
