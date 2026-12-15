//! What other modules may use: the on-behalf services, the services the factor kinds and the sign-in step build on, and the
//! data types.

pub use crate::modules::identity::modules::authentication::modules::factor::data::{
    FactorActivityRow, FactorContext, FactorError, FactorKind, FactorRefusalReason, FactorRetirementHook, FactorRow,
};
pub use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::{
    FactorQueryOnBehalfService, FactorStepUpQueryOnBehalfService, FactorUpdateOnBehalfService,
};
pub use crate::modules::identity::modules::authentication::modules::factor::services::{
    FactorCreationService, FactorQueryService, FactorUpdateService, FactorUseCreationService, FactorUseQueryService,
    FactorUseUpdateService, MAX_FAILURES,
};
