//! What other modules may use: the admin shell's middleware and layout type.

pub use crate::modules::web_shell::modules::admin::data::WebShellAdminLayout;
pub use crate::modules::web_shell::modules::admin::data_views::WebShellAdminLayoutDataView;
pub use crate::modules::web_shell::modules::admin::middleware::in_admin_shell;
