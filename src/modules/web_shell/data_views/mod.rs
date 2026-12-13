mod web_shell_layout_data_view;
mod web_shell_shared_data_view;
mod web_shell_signed_in_user_data_view;

pub(in crate::modules::web_shell) use web_shell_layout_data_view::WebShellLayoutDataView;
pub(in crate::modules::web_shell) use web_shell_shared_data_view::WebShellSharedDataView;
pub use web_shell_signed_in_user_data_view::WebShellSignedInUserDataView;
