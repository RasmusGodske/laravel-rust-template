use std::future::Future;
use std::pin::Pin;

use laravel::str::Uuid;

use super::FactorKind;

/// What a retirement hook does: it runs once the factor is retired.
pub type FactorRetirementFuture = Pin<Box<dyn Future<Output = laravel::Result<()>> + Send>>;

/// How a kind cleans up after its factor is retired (an authenticator's secret is useless then): submit one with `inventory::submit!`.
pub struct FactorRetirementHook {
    pub kind: FactorKind,
    pub on_retired: fn(Uuid) -> FactorRetirementFuture,
}

inventory::collect!(FactorRetirementHook);
