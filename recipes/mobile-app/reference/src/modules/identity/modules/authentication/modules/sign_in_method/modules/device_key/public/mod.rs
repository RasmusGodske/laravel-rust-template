//! What other modules may use: the on-behalf services, the data types, forgetting a user's phones, the push targets of a user, and the
//! handlers the routes tree mounts.

pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data::{
    DeviceKeyError, DeviceKeyIssueInput, DeviceKeyIssued, DeviceKeyPushInput, DeviceKeyPushTarget, DeviceKeyRefusalReason,
    DeviceKeyRow, DeviceKeySignInInput,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::data_views::DeviceKeyPhonesDataView;
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::on_behalf::{
    DeviceKeyCreationOnBehalfService, DeviceKeyDeletionOnBehalfService, DeviceKeyQueryOnBehalfService,
    DeviceKeyUpdateOnBehalfService,
};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::services::{DeviceKeyDeletionService, DeviceKeyQueryService};
pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::views::DeviceKeyPhonesViewData;

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::role_handlers::web;
}
