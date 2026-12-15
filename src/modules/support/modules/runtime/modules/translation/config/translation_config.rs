use laravel::config::Section;

/// Which language the app falls back to when a person says nothing.
#[derive(Clone, Debug, Section)]
pub struct TranslationConfig {
    /// The default language, a tag the files have (`en`, `da`). Messages missing in it fall back to English.
    #[env("APP_LOCALE", default = "en")]
    pub locale: String,
}
