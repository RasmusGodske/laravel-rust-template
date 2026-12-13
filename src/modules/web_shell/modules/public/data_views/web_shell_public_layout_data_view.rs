use crate::modules::web_shell::modules::public::data::WebShellPublicLayout;

/// The layout data of a public page: the app's name, and nothing about any person.
pub struct WebShellPublicLayoutDataView;

impl WebShellPublicLayoutDataView {
    pub fn view() -> WebShellPublicLayout {
        WebShellPublicLayout {
            app_name: laravel::config().app.name.clone(),
        }
    }
}
