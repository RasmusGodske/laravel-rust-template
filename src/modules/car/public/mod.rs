//! What other modules may use: the on-behalf services and data views, the data and view types, and the handlers and tool set
//! the routes tree mounts.

pub use crate::modules::car::data::{CarError, CarFormValues, CarInput, CarRefusalReason, CarRow};
pub use crate::modules::car::data_views::{
    CarEditFormDataView, CarIndexDataView, CarMobileIndexDataView, CarNewFormDataView, CarShowDataView,
};
pub use crate::modules::car::events::{CarCreatedPayload, CarDeletedPayload, CarUpdatedPayload};
pub use crate::modules::car::services::on_behalf::{
    CarCreationOnBehalfService, CarDeletionOnBehalfService, CarQueryOnBehalfService, CarUpdateOnBehalfService,
};
pub use crate::modules::car::views::{CarFormViewData, CarIndexViewData, CarMobileIndexViewData, CarShowViewData};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::car::role_handlers::{api, mcp, web};
}
