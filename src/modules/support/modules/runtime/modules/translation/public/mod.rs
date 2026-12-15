//! What other modules may use: translating a message, choosing a language, and the middleware the routes tree applies.

pub use crate::modules::support::modules::runtime::modules::translation::config::TranslationConfig;
pub use crate::modules::support::modules::runtime::modules::translation::data::TranslationArg;
pub use crate::modules::support::modules::runtime::modules::translation::middleware::set_translation_language;
pub use crate::modules::support::modules::runtime::modules::translation::services::{
    SOURCE_LANGUAGE, TranslationLanguageQueryService, TranslationQueryService,
};
