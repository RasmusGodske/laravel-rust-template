//! What other modules may use: the Inertia middleware that shares every page's props, the types of the frame, and the
//! user menu the signed-in shells compose.

pub use crate::modules::web_shell::data::{
    WebShellErrorDetail, WebShellKind, WebShellLayout, WebShellNavEntry, WebShellSignedInUser,
};
pub use crate::modules::web_shell::data_views::WebShellSignedInUserDataView;
pub use crate::modules::web_shell::middleware::HandleInertiaRequests;
pub use crate::modules::web_shell::services::WebShellKindService;
pub use crate::modules::web_shell::views::{WebShellErrorViewData, WebShellSharedViewData};
