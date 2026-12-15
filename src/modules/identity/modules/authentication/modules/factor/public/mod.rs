//! What other modules may use: the on-behalf services, the services the factor kinds and the sign-in step build on, and the
//! data types.

pub use crate::modules::identity::modules::authentication::modules::factor::data::{
    FactorActivityRow, FactorContext, FactorError, FactorKind, FactorRefusalReason, FactorRetirementHook, FactorRow,
    FactorsResetOutcome,
};
pub use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::{
    FactorQueryOnBehalfService, FactorResetUpdateOnBehalfService, FactorStepUpQueryOnBehalfService, FactorUpdateOnBehalfService,
    FactorVerifyUpdateOnBehalfService,
};
pub use crate::modules::identity::modules::authentication::modules::factor::services::{
    FactorCreationService, FactorQueryService, FactorResetUpdateService, FactorUpdateService, FactorUseCreationService, FactorUseQueryService,
    FactorUseUpdateService, MAX_FAILURES,
};
pub use crate::modules::identity::modules::authentication::modules::factor::data::{FactorRenameInput, FactorResetInput, FactorVerifyInput};
pub use crate::modules::identity::modules::authentication::modules::factor::data_views::PersonFactorsDataView;
pub use crate::modules::identity::modules::authentication::modules::factor::views::PersonFactorsViewData;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::factor::role_handlers::web;
}
