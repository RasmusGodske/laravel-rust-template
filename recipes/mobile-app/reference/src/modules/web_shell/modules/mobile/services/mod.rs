mod app_link_query_service;
mod app_shell_query_service;
pub mod on_behalf;

pub(in crate::modules::web_shell::modules::mobile) use app_link_query_service::AppLinkQueryService;
pub use app_shell_query_service::AppShellQueryService;
