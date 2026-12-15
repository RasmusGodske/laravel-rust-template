use laravel::model::create;
use laravel::str::Uuid;

use super::FactorUpdateService;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorKind;
use crate::modules::identity::modules::authentication::modules::factor::models::FactorUse;

/// The one place a use of a factor, or a failed attempt, is written down.
pub struct FactorUseCreationService;

impl FactorUseCreationService {
    /// A factor was used successfully. It stamps the factor's last use too. `attempt_id` is the sign-in it was part of;
    /// `session_id` the session it was proven in (a step-up).
    pub async fn succeeded(
        user_id: Uuid,
        factor_id: Uuid,
        kind: FactorKind,
        attempt_id: Option<Uuid>,
        session_id: Option<Uuid>,
        ip: Option<String>,
    ) -> laravel::Result<()> {
        Self::write(user_id, Some(factor_id), kind, "succeeded", attempt_id, session_id, ip).await?;
        FactorUpdateService::touch_used(factor_id).await
    }

    /// A wrong code, a bad signature, an expired link.
    pub async fn failed(
        user_id: Uuid,
        factor_id: Option<Uuid>,
        kind: FactorKind,
        attempt_id: Option<Uuid>,
        session_id: Option<Uuid>,
        ip: Option<String>,
    ) -> laravel::Result<()> {
        Self::write(user_id, factor_id, kind, "failed", attempt_id, session_id, ip).await
    }

    async fn write(
        user_id: Uuid,
        factor_id: Option<Uuid>,
        kind: FactorKind,
        outcome: &str,
        sign_in_attempt_id: Option<Uuid>,
        user_session_id: Option<Uuid>,
        ip: Option<String>,
    ) -> laravel::Result<()> {
        let kind = kind.as_str();
        create!(FactorUse {
            user_id,
            factor_id,
            kind,
            outcome,
            sign_in_attempt_id,
            user_session_id,
            ip_address: ip,
        })
        .await?;
        Ok(())
    }
}
