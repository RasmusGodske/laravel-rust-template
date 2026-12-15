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
                let Ok(tag) = language.parse::<LanguageIdentifier>() else { continue };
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

    /// The languages that have any message, sorted.
    pub(in crate::modules::support::modules::runtime::modules::translation) fn languages() -> Vec<String> {
        Self::bundles().keys().cloned().collect()
    }

    /// The message `key` in `language`, or none when that language has no such message.
    pub(in crate::modules::support::modules::runtime::modules::translation) fn format(language: &str, key: &str, args: &[(&str, TranslationArg)]) -> Option<String> {
        let bundle = Self::bundles().get(language)?;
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
        Some(bundle.format_pattern(pattern, Some(&fluent_args), &mut errors).into_owned())
    }
}
