use std::collections::BTreeMap;
use std::sync::OnceLock;

use fluent_bundle::concurrent::FluentBundle;
use fluent_bundle::{FluentArgs, FluentResource, FluentValue};
use unic_langid::LanguageIdentifier;

use crate::modules::support::modules::runtime::modules::translation::data::TranslationArg;

include!(concat!(env!("OUT_DIR"), "/translations.rs"));

type Bundle = FluentBundle<FluentResource>;

/// Every message of every module, one bundle per language, built once. It does not care who asks.
pub(in crate::modules::support::modules::runtime::modules::translation) struct TranslationCatalogQueryService;

impl TranslationCatalogQueryService {
    fn bundles() -> &'static BTreeMap<String, Bundle> {
        static BUNDLES: OnceLock<BTreeMap<String, Bundle>> = OnceLock::new();
        BUNDLES.get_or_init(|| {
            let mut bundles: BTreeMap<String, Bundle> = BTreeMap::new();
            for (language, source) in EMBEDDED_TRANSLATIONS {
                let Ok(tag) = language.parse::<LanguageIdentifier>() else {
                    continue;
                };
                // A file with a syntax error still gives the messages that parsed: one bad line must not take a page down.
                let resource = match FluentResource::try_new((*source).to_owned()) {
                    Ok(resource) => resource,
                    Err((resource, _)) => resource,
                };
                let bundle = bundles.entry((*language).to_owned()).or_insert_with(|| {
                    let mut bundle = FluentBundle::new_concurrent(vec![tag]);
                    // Isolation marks around every value would show up in tests, mail and screen readers.
                    bundle.set_use_isolating(false);
                    bundle
                });
                bundle.add_resource_overriding(resource);
            }
            bundles
        })
    }

    /// One message of a source text in a language, with nothing else loaded: what a unit test of a language's plural rules reads.
    #[cfg(test)]
    fn format_source(language: &str, source: &str, key: &str, args: &[(&str, TranslationArg)]) -> Option<String> {
        let tag = language.parse::<LanguageIdentifier>().ok()?;
        let resource = FluentResource::try_new(source.to_owned()).ok()?;
        let mut bundle: Bundle = FluentBundle::new_concurrent(vec![tag]);
        bundle.set_use_isolating(false);
        bundle.add_resource_overriding(resource);
        Self::format_in(&bundle, key, args)
    }

    /// The languages that have any message, sorted.
    pub(in crate::modules::support::modules::runtime::modules::translation) fn languages() -> Vec<String> {
        Self::bundles().keys().cloned().collect()
    }

    /// The message `key` in `language`, or none when that language has no such message.
    pub(in crate::modules::support::modules::runtime::modules::translation) fn format(
        language: &str,
        key: &str,
        args: &[(&str, TranslationArg)],
    ) -> Option<String> {
        Self::format_in(Self::bundles().get(language)?, key, args)
    }

    fn format_in(bundle: &Bundle, key: &str, args: &[(&str, TranslationArg)]) -> Option<String> {
        let pattern = bundle.get_message(key)?.value()?;
        let mut fluent_args = FluentArgs::new();
        for (name, value) in args {
            fluent_args.set(
                *name,
                match value {
                    TranslationArg::Text(text) => FluentValue::from(text.clone()),
                    TranslationArg::Number(number) => FluentValue::from(*number),
                },
            );
        }
        let mut errors = Vec::new();
        Some(
            bundle
                .format_pattern(pattern, Some(&fluent_args), &mut errors)
                .into_owned(),
        )
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const PLURAL: &str = "files = { $count ->\n    [one] { $count } plik\n    [few] { $count } pliki\n    [many] { $count } plików\n   *[other] { $count } pliku\n}";

    #[test]
    fn a_language_chooses_its_own_plural_form_from_the_number() {
        let say = |count: i64| {
            TranslationCatalogQueryService::format_source("pl", PLURAL, "files", &[("count", count.into())]).unwrap()
        };
        assert_eq!(say(1), "1 plik");
        assert_eq!(say(3), "3 pliki");
        assert_eq!(say(5), "5 plików");
        assert_eq!(say(22), "22 pliki");
    }

    #[test]
    fn a_message_nobody_has_is_none_so_the_caller_can_fall_back() {
        assert_eq!(
            TranslationCatalogQueryService::format_source("pl", PLURAL, "nothing", &[]),
            None
        );
    }
}
