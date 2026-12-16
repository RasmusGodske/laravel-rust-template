use super::TranslationCatalogQueryService;
use super::translation_query_service::SOURCE_LANGUAGE;
use crate::modules::support::modules::runtime::modules::translation::config::TranslationConfig;

/// The context key that holds the language of the request being served.
pub(in crate::modules::support::modules::runtime::modules::translation) const CONTEXT_KEY: &str = "language";

/// Which language a person is spoken to in.
pub struct TranslationLanguageQueryService;

impl TranslationLanguageQueryService {
    /// A person's own setting wins, then what their browser asks for (`Accept-Language`, best first), then `APP_LANGUAGE`. Only
    /// languages the app has texts for are chosen.
    #[must_use]
    pub fn choose(preferred: Option<&str>, accept_language: Option<&str>) -> String {
        let available = TranslationCatalogQueryService::languages();
        let has = |tag: &str| available.iter().any(|language| language == tag);
        let base_of = |tag: &str| tag.split('-').next().unwrap_or(tag).to_ascii_lowercase();
        if let Some(own) = preferred.map(base_of).filter(|tag| has(tag)) {
            return own;
        }
        let mut asked: Vec<(f32, String)> = accept_language
            .unwrap_or_default()
            .split(',')
            .filter_map(|part| {
                let mut pieces = part.trim().split(';');
                let tag = pieces.next()?.trim();
                let weight = pieces
                    .find_map(|piece| piece.trim().strip_prefix("q=")?.parse::<f32>().ok())
                    .unwrap_or(1.0);
                (!tag.is_empty() && tag != "*").then(|| (weight, base_of(tag)))
            })
            .collect();
        asked.sort_by(|a, b| b.0.total_cmp(&a.0));
        if let Some((_, tag)) = asked.into_iter().find(|(_, tag)| has(tag)) {
            return tag;
        }
        let default = laravel::config().section::<TranslationConfig>().language.clone();
        if has(&default) {
            default
        } else {
            SOURCE_LANGUAGE.to_owned()
        }
    }

    /// The language of the request being served; the default outside a request (a job, a command).
    #[must_use]
    pub fn current() -> String {
        laravel::context::get::<String>(CONTEXT_KEY).unwrap_or_else(|| Self::choose(None, None))
    }
}
