use laravel::config::Section;

/// Which language the app falls back to when a person says nothing.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::support::modules::runtime::modules::translation) struct TranslationConfig {
    /// The default language, a tag the files have (`en`, `da`). Messages missing in it fall back to English.
    #[env("APP_LANGUAGE", default = "en")]
    pub(in crate::modules::support::modules::runtime::modules::translation) language: String,
}
