use crate::modules::web_shell::data::WebShellKind;

/// Where a request's shell is written down and read: the route group says it, the shared props read it when the page renders.
pub struct WebShellKindService;

const KEY: &str = "web_shell";

impl WebShellKindService {
    /// Called by the middleware of a shell, once per request.
    pub fn tag(kind: WebShellKind) {
        laravel::context::add(KEY, kind);
    }

    /// The shell of this request, or none for a route that no shell frames (the fallback, an error).
    #[must_use]
    pub fn current() -> Option<WebShellKind> {
        laravel::context::get::<WebShellKind>(KEY)
    }
}
