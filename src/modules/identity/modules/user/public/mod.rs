//! What other modules may use: the on-behalf services and data views, the data and view types, the admin check, and the
//! handlers the routes tree mounts.

pub use crate::modules::identity::modules::user::data::{
    UserAdminInput, UserError, UserIdentity, UserInvitationFuture, UserInvitationHook, UserMenu, UserNewInput,
    UserProfileInput, UserRefusalReason, UserRemovalFuture, UserRemovalHook, UserRow,
};
pub use crate::modules::identity::modules::user::data_views::{
    UserActivityDataView, UserIndexDataView, UserInviteDataView, UserProfileDataView,
};
pub use crate::modules::identity::modules::user::middleware::require_admin::require_admin;
pub use crate::modules::identity::modules::user::services::on_behalf::{
    ProtectedDataQueryOnBehalfService, ProtectedDataUpdateOnBehalfService, UserCreationOnBehalfService,
    UserDeletionOnBehalfService, UserQueryOnBehalfService, UserUpdateOnBehalfService,
};
pub use crate::modules::identity::modules::user::services::{UserAdministratorResolutionService, UserIdentityService};
pub use crate::modules::identity::modules::user::views::{
    UserActivityViewData, UserIndexViewData, UserInviteViewData, UserProfileViewData,
};

/// The entry points the routes tree mounts, by kind.
pub mod handlers {
    pub use crate::modules::identity::modules::user::role_handlers::web;
}
