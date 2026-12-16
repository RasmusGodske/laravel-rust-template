use crate::modules::support::modules::runtime::modules::app_version::AppVersion;
use crate::modules::support::modules::runtime::modules::error_tracking::data::{
    ErrorReport, ErrorReportInput, ErrorReportTags,
};

/// The one place a report is made. It copies a few chosen fields; nothing is passed through, so nothing else can arrive.
pub struct ErrorReportCreationService;

impl ErrorReportCreationService {
    pub fn build(input: &ErrorReportInput, environment: &str, event_id: String, timestamp: String) -> ErrorReport {
        let message = input
            .messages
            .iter()
            .map(|message| Self::scrub(message))
            .collect::<Vec<_>>()
            .join(": ");
        ErrorReport {
            event_id,
            timestamp,
            level: "error",
            platform: "other",
            message,
            release: AppVersion::current().version.to_owned(),
            environment: environment.to_owned(),
            tags: ErrorReportTags {
                status: input.status.to_string(),
                // An id, never a name or an email; whatever the context holds under this key is cut to the shape of an id.
                actor_id: input
                    .context
                    .get("actor_id")
                    .map(|id| {
                        id.chars()
                            .filter(|c| c.is_ascii_hexdigit() || *c == '-')
                            .take(36)
                            .collect()
                    })
                    .unwrap_or_default(),
                location: input.location.clone().unwrap_or_default(),
            },
        }
    }

    /// Blanks what looks like personal or secret data: a word with an `@`, a long run of letters and digits (a token), a long number.
    fn scrub(message: &str) -> String {
        message
            .split_whitespace()
            .map(|word| {
                let bare = word.trim_matches(|c: char| !c.is_alphanumeric() && c != '@' && c != '.');
                let long_token =
                    bare.len() >= 24 && bare.chars().all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
                let long_number = bare.len() >= 7 && bare.chars().all(|c| c.is_ascii_digit());
                if bare.contains('@') || long_token || long_number {
                    "[removed]".to_owned()
                } else {
                    word.to_owned()
                }
            })
            .collect::<Vec<_>>()
            .join(" ")
    }
}
