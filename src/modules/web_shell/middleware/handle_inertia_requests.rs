use laravel::inertia::{self, Props, RootPage};
use laravel::prelude::*;
use laravel::view::Html;

use crate::modules::identity::modules::authentication::CurrentActorQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationLanguageQueryService;
use crate::modules::web_shell::data::WebShellRootView;
use crate::modules::web_shell::data_views::{WebShellLayoutDataView, WebShellSharedDataView};
use crate::modules::web_shell::services::WebShellPageFileQueryService;

/// The one Inertia middleware of the web routes, attached once, globally: Inertia keeps only the innermost of nested
/// Inertia middleware, so a shell cannot bring one of its own. It shares the one-time message and, lazily, the layout data
/// of the shell the route's group said (`shell`), which the shell's own data view composes when the page renders.
pub struct HandleInertiaRequests;

impl inertia::Middleware for HandleInertiaRequests {
    async fn share(&self, request: &Request) -> laravel::Result<Props> {
        let status = request
            .session()
            .ok()
            .and_then(|session| session.get::<String>("status"));
        let problem = request
            .session()
            .ok()
            .and_then(|session| session.get::<String>("problem"));
        Ok(
            WebShellSharedDataView::view(status, problem, TranslationLanguageQueryService::current())
                .into_props()
                .with(
                    "shell",
                    inertia::try_lazy(|| async {
                        // The junction resolved the actor, once, before the page rendered.
                        let actor = CurrentActorQueryService::get();
                        WebShellLayoutDataView::new(actor.as_ref()).view().await
                    }),
                ),
        )
    }

    /// The root view preloads the page's own file, found from its component.
    fn root_view(&self, page: &RootPage<'_>) -> laravel::Result<Html> {
        let data = WebShellRootView {
            page: page.page(),
            page_file: WebShellPageFileQueryService::of(&page.page().component),
            view_data: page.view_data(),
        };
        laravel::view::view("app", data)
            .with_html("inertia", page.body())
            .with_html("inertia_head", page.head())
            .render()
    }

    fn error_page(&self) -> Option<&str> {
        Some("web_shell/Error")
    }
}
