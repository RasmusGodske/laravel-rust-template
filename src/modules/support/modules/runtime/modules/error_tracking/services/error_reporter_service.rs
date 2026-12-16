use laravel::time::Timestamp;

use super::{ErrorReportCreationService, ErrorReportDeliveryService, KnownErrorQueryService};
use crate::modules::support::modules::runtime::modules::error_tracking::config::ErrorTrackingConfig;
use crate::modules::support::modules::runtime::modules::error_tracking::data::{ErrorDsn, ErrorReportInput};

/// What `src/app.rs` registers as the reporter of every failure.
pub struct ErrorReporterService;

impl ErrorReporterService {
    /// The framework's reporter: reports in the background, and only when a key is set and the error is not a known one.
    pub fn report(error: &laravel::Error) {
        let settings = laravel::config();
        let config = settings.section::<ErrorTrackingConfig>();
        let Some(dsn) = config.dsn.as_deref().and_then(ErrorDsn::parse) else {
            return;
        };
        let input = ErrorReportInput {
            status: error.status().as_u16(),
            messages: error.chain().map(|message| message.to_string()).collect(),
            location: error.location().map(|location| location.to_string()),
            context: laravel::context::all()
                .into_iter()
                .map(|(key, value)| (key.to_string(), value.to_string()))
                .collect(),
        };
        let environment = config.environment.clone();
        laravel::task::spawn(async move {
            Self::send(&input, &environment, &dsn).await;
        });
    }

    /// Builds and posts one report unless it is a known error. Public for the tests; `report` is the way in.
    pub async fn send(input: &ErrorReportInput, environment: &str, dsn: &ErrorDsn) {
        let now: Timestamp = laravel::now().into();
        let today = now.to_string().chars().take(10).collect::<String>();
        if KnownErrorQueryService::is_known(&input.messages, &today) {
            return;
        }
        let report = ErrorReportCreationService::build(
            input,
            environment,
            laravel::str::uuid().to_string().replace('-', ""),
            now.to_string(),
        );
        ErrorReportDeliveryService::deliver(&report, dsn).await;
    }
}
