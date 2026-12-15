use laravel::model::create;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::data::FactorKind;
use crate::modules::identity::modules::authentication::modules::factor::models::FactorChange;

/// The one place a change to someone's factors is written down.
pub(in crate::modules::identity::modules::authentication::modules::factor) struct FactorChangeCreationService;

impl FactorChangeCreationService {
    /// `change`: `added`, `renamed`, `retired` or `reset`. `changed_by` is whoever did it.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn record(
        user_id: Uuid,
        factor_id: Option<Uuid>,
        kind: FactorKind,
        change: &str,
        changed_by: Option<Uuid>,
    ) -> laravel::Result<FactorChange> {
        let kind = kind.as_str();
        create!(FactorChange {
            user_id,
            factor_id,
            kind,
            change,
            changed_by_user_id: changed_by,
        })
        .await
    }
}
