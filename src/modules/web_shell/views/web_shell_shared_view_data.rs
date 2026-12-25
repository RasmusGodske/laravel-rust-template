use laravel_rust_wayfinder::SharedProps;

use crate::modules::web_shell::data::WebShellLayout;

/// The props every page receives, whether or not anyone is signed in. What a shell's layout needs sits under `shell`:
/// it is empty here and filled in by the middleware of the shell the route belongs to.
#[derive(SharedProps)]
pub struct WebShellSharedViewData {
    /// A one-time message from the last request, such as "Saved.".
    pub status: Option<String>,
    /// A one-time message from the last request that says what did not work (a wrong code), shown where the person did it.
    pub problem: Option<String>,
    /// The language of this request, a tag the translation files have (`en`, `da`): the frontend picks its texts by it.
    pub language: String,
    pub shell: Option<WebShellLayout>,
}
