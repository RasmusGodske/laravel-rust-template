use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::data::FactorKind;
use crate::modules::identity::modules::authentication::modules::factor::models::Factor;

/// Every read of factors. It does not care who asks.
pub struct FactorQueryService;

impl FactorQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn find(
        id: Uuid,
    ) -> laravel::Result<Option<Factor>> {
        Factor::find(id).await
    }

    /// Every factor a person ever set up, retired ones too: for erasing what hangs off them.
    pub async fn all_of_user(user_id: Uuid) -> laravel::Result<Vec<Factor>> {
        Factor::query().filter(Factor::user_id.eq(user_id)).get().await
    }

    /// What a person has set up and not retired, oldest first.
    pub(in crate::modules::identity::modules::authentication::modules::factor) async fn active_of_user(
        user_id: Uuid,
    ) -> laravel::Result<Vec<Factor>> {
        Factor::query()
            .filter(Factor::user_id.eq(user_id) & Factor::retired_at.is_null())
            .order_by(Factor::created_at.asc())
            .get()
            .await
    }

    /// The kinds this person can use right now.
    pub async fn active_kinds(user_id: Uuid) -> laravel::Result<Vec<FactorKind>> {
        Ok(Self::active_of_user(user_id)
            .await?
            .iter()
            .filter_map(|factor| FactorKind::parse(&factor.kind))
            .collect())
    }

    /// The factor of the kind this person set up, if any (the first, when there are several).
    pub async fn active_of_kind(user_id: Uuid, kind: FactorKind) -> laravel::Result<Option<Uuid>> {
        Ok(Self::active_of_user(user_id)
            .await?
            .into_iter()
            .find(|factor| factor.kind == kind.as_str())
            .map(|factor| factor.id))
    }
}
