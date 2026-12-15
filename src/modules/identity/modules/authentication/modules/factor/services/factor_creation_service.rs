use laravel::model::create;
use laravel::str::Uuid;

use super::FactorChangeCreationService;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorKind;
use crate::modules::identity::modules::authentication::modules::factor::models::Factor;

/// The one place a factor is set up. A kind's module calls it once its own details are proven (the code was entered, the key was made).
pub struct FactorCreationService;

impl FactorCreationService {
    pub async fn create(user_id: Uuid, kind: FactorKind, name: &str) -> laravel::Result<Uuid> {
        let name = name.trim().chars().take(60).collect::<String>();
        let kind_name = kind.as_str();
        let factor = laravel::db::transaction(async |_| {
            let factor = create!(Factor {
                user_id,
                kind: kind_name,
                name,
            })
            .await?;
            FactorChangeCreationService::record(user_id, Some(factor.id), kind, "added", Some(user_id)).await?;
            Ok::<_, laravel::Error>(factor)
        })
        .await?;
        Ok(factor.id)
    }
}
