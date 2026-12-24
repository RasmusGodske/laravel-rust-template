use crate::modules::support::modules::runtime::modules::error_tracking::data::{ErrorDsn, ErrorReport};

/// Posts a report to the tracker. A tracker that is down is logged at `warn` and never raised: an error about reporting an error
/// would report itself.
pub(in crate::modules::support::modules::runtime::modules::error_tracking) struct ErrorReportDeliveryService;

impl ErrorReportDeliveryService {
    pub async fn deliver(report: &ErrorReport, dsn: &ErrorDsn) {
        let auth = format!(
            "Sentry sentry_version=7, sentry_client=laravel-rust-template/1, sentry_key={}",
            dsn.key
        );
        let sent = laravel::http::client::post(dsn.store_url.as_str())
            .header("X-Sentry-Auth", auth)
            .json(serde_json::json!(report))
            .configure_transport(|transport| {
                transport.redirect(laravel::http::client::reqwest::redirect::Policy::none())
            })
            .await;
        if let Err(error) = sent {
            crate::log_event!(warn, "error_tracking.unreachable", %error, "the error tracker could not be reached");
        }
    }
}
