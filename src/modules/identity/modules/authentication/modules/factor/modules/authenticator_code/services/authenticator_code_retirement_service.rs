use std::future::Future;
use std::pin::Pin;

use laravel::str::Uuid;

use super::AuthenticatorSecretUpdateService;
use crate::modules::identity::modules::authentication::modules::factor::{FactorKind, FactorRetirementHook};

/// Hooks the retirement of an authenticator factor, so its secret is blanked.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorCodeRetirementService;

impl AuthenticatorCodeRetirementService {
    fn on_retired(factor_id: Uuid) -> Pin<Box<dyn Future<Output = laravel::Result<()>> + Send>> {
        Box::pin(async move { AuthenticatorSecretUpdateService::clear_of_factor(factor_id).await })
    }
}

inventory::submit! {
    FactorRetirementHook { kind: FactorKind::AuthenticatorCode, on_retired: AuthenticatorCodeRetirementService::on_retired }
}
