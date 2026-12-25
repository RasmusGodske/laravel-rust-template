use crate::modules::web_shell::views::WebShellSharedViewData;

/// The props every page shares: the one-time message, and an empty place for the shell's own data.
pub(in crate::modules::web_shell) struct WebShellSharedDataView;

impl WebShellSharedDataView {
    pub(in crate::modules::web_shell) fn view(
        status: Option<String>,
        problem: Option<String>,
        language: String,
    ) -> WebShellSharedViewData {
        WebShellSharedViewData {
            status,
            problem,
            language,
            shell: None,
        }
    }
}
