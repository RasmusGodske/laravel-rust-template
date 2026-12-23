//! What other modules may use: the on-behalf services and data views, the data and view types, and the handlers the routes tree
//! mounts.

pub use crate::modules::identity::modules::service_account::data::{
    ServiceAccountError, ServiceAccountInput, ServiceAccountRefusalReason, ServiceAccountRow,
};
pub use crate::modules::identity::modules::service_account::data_views::{
    ServiceAccountIndexDataView, ServiceAccountNewDataView,
};
pub use crate::modules::identity::modules::service_account::services::ServiceAccountIdentityService;
pub use crate::modules::identity::modules::service_account::services::on_behalf::{
    ServiceAccountCreationOnBehalfService, ServiceAccountDeletionOnBehalfService, ServiceAccountQueryOnBehalfService,
    ServiceAccountUpdateOnBehalfService,
};
pub use crate::modules::identity::modules::service_account::views::{
    ServiceAccountIndexViewData, ServiceAccountNewViewData,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::service_account::role_handlers::web;
}
