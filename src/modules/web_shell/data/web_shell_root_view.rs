use laravel::inertia::PageObject;
use serde::Serialize;
use serde_json::{Map, Value};

/// What the root HTML document (`resources/views/app.html`) is rendered with, beside the page's markup: the page, the page's own
/// data for this view, and the file of the page's component so the first visit can preload it.
#[derive(Serialize)]
pub(in crate::modules::web_shell) struct WebShellRootView<'a> {
    pub(in crate::modules::web_shell) page: &'a PageObject,
    pub(in crate::modules::web_shell) page_file: String,
    #[serde(flatten)]
    pub(in crate::modules::web_shell) view_data: &'a Map<String, Value>,
}
