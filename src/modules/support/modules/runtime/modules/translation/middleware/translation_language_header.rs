use laravel::http::{Next, Request, Response, middleware};

use crate::modules::support::modules::runtime::modules::translation::config::TranslationConfig;
use crate::modules::support::modules::runtime::modules::translation::services::{
    CONTEXT_KEY, TranslationLanguageQueryService,
};

/// Decides the language of the request once and says so on the request's context and on the response. The browser's `Accept-Language` counts only when
/// `APP_LANGUAGE_FROM_BROWSER` is on; otherwise everyone gets `APP_LANGUAGE`.
#[middleware]
pub async fn set_translation_language(request: Request, next: Next) -> Response {
    let asked = laravel::config().section::<TranslationConfig>().from_browser;
    let language = TranslationLanguageQueryService::choose(None, request.header("accept-language").filter(|_| asked));
    laravel::context::add(CONTEXT_KEY, language.clone());
    next.run(request)
        .await
        .with_header("content-language", language.as_str())
}
