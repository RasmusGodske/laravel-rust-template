mod web_shell_kind_service;
mod web_shell_page_file_query_service;

pub use web_shell_kind_service::WebShellKindService;
pub(in crate::modules::web_shell) use web_shell_page_file_query_service::WebShellPageFileQueryService;
