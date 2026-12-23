use laravel::config::Section;

/// Which language the app speaks: the default, and whether the browser's own language may replace it.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::support::modules::runtime::modules::translation) struct TranslationConfig {
    /// The default language, a tag the files have (`en`, `da`). Messages missing in it fall back to English.
    #[env("APP_LANGUAGE", default = "en")]
    pub(in crate::modules::support::modules::runtime::modules::translation) language: String,
    /// Whether the language the browser asks for (`Accept-Language`) is followed. Off by default: everyone is spoken to in `APP_LANGUAGE`.
    #[env("APP_LANGUAGE_FROM_BROWSER", default = false)]
    pub(in crate::modules::support::modules::runtime::modules::translation) from_browser: bool,
}
