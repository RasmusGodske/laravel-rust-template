use super::{TranslationCatalogQueryService, TranslationLanguageQueryService};
use crate::modules::support::modules::runtime::modules::translation::data::TranslationArg;

/// The source language every other language falls back to.
pub const SOURCE_LANGUAGE: &str = "en";

/// A message in a language. It never fails: a language without the message gets English, and a key nobody has is shown as itself.
pub struct TranslationQueryService;

impl TranslationQueryService {
    /// `key` in `language`.
    #[must_use]
    pub fn text(language: &str, key: &str, args: &[(&str, TranslationArg)]) -> String {
        TranslationCatalogQueryService::format(language, key, args)
            .or_else(|| {
                // `da-DK` is looked up as `da`.
                language
                    .split_once('-')
                    .and_then(|(base, _)| TranslationCatalogQueryService::format(base, key, args))
            })
            .or_else(|| TranslationCatalogQueryService::format(SOURCE_LANGUAGE, key, args))
            .unwrap_or_else(|| {
                crate::log_event!(
                    warn,
                    "translation.missing",
                    translation_key = key,
                    "no translation for the key in any language"
                );
                key.to_owned()
            })
    }

    /// `key` in the language of the request being served.
    #[must_use]
    pub fn text_now(key: &str, args: &[(&str, TranslationArg)]) -> String {
        Self::text(&TranslationLanguageQueryService::current(), key, args)
    }

    /// `key` in the app's default language: for a message to someone whose own language is not known (an email that an administrator caused).
    #[must_use]
    pub fn text_default(key: &str, args: &[(&str, TranslationArg)]) -> String {
        Self::text(&TranslationLanguageQueryService::choose(None, None), key, args)
    }

    /// The languages the app has texts for.
    #[must_use]
    pub fn languages() -> Vec<String> {
        TranslationCatalogQueryService::languages()
    }
}
