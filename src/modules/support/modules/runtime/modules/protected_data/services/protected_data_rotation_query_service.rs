use crate::modules::support::modules::runtime::modules::protected_data::models::ProtectedDataRotation;

/// Every read of the rotation positions.
pub(in crate::modules::support::modules::runtime::modules::protected_data) struct ProtectedDataRotationQueryService;

impl ProtectedDataRotationQueryService {
    pub(in crate::modules::support::modules::runtime::modules::protected_data) async fn of_column(
        name: &str,
    ) -> laravel::Result<Option<ProtectedDataRotation>> {
        ProtectedDataRotation::query()
            .filter(ProtectedDataRotation::column_name.eq(name))
            .first()
            .await
    }
}
