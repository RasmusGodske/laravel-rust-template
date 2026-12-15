use crate::modules::support::modules::runtime::modules::error_tracking::data::KnownError;

/// The errors left alone on purpose, from `known-errors.json` at the repository root (compiled in, so the list ships with the build).
pub struct KnownErrorQueryService;

impl KnownErrorQueryService {
    fn list() -> Vec<KnownError> {
        let text = include_str!(concat!(env!("CARGO_MANIFEST_DIR"), "/known-errors.json"));
        serde_json::from_str(text).unwrap_or_default()
    }

    /// Whether a message belongs to a known error whose end date has not passed. `today` is `YYYY-MM-DD`.
    pub fn is_known(messages: &[String], today: &str) -> bool {
        Self::is_known_in(&Self::list(), messages, today)
    }

    /// The same question about a given list.
    pub fn is_known_in(list: &[KnownError], messages: &[String], today: &str) -> bool {
        list.iter().any(|known| {
            known.until.as_str() >= today && messages.iter().any(|message| message.contains(&known.contains))
        })
    }
}
