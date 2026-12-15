use laravel::http::{Next, Request, Response, middleware};

use crate::modules::support::modules::runtime::modules::translation::services::{
    CONTEXT_KEY, TranslationLanguageQueryService,
};

/// Decides the language of the request once, from the browser's `Accept-Language`, and says so on the request's context and on the response.
#[middleware]
pub async fn set_translation_language(request: Request, next: Next) -> Response {
    let language = TranslationLanguageQueryService::choose(None, request.header("accept-language"));
    laravel::context::add(CONTEXT_KEY, language.clone());
    next.run(request)
        .await
        .with_header("content-language", language.as_str())
}
