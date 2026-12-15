use crate::modules::web_shell::modules::mobile::data::WebShellMobileAppShell;

/// Where a request's native shell is written down and read: the mobile middleware says it, the layout reads it when the page renders.
pub struct AppShellQueryService;

const KEY: &str = "app_shell";

impl AppShellQueryService {
    /// Called by the mobile middleware, once per request, with the User-Agent.
    pub fn tag(user_agent: Option<&str>) {
        if let Some(shell) = user_agent.and_then(WebShellMobileAppShell::parse) {
            laravel::context::add(KEY, shell);
        }
    }

    /// The native shell of this request, or none for a browser.
    #[must_use]
    pub fn current() -> Option<WebShellMobileAppShell> {
        laravel::context::get::<WebShellMobileAppShell>(KEY)
    }
}
