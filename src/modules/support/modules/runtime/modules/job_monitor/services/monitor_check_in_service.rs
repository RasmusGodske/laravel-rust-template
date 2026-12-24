use crate::modules::support::modules::runtime::modules::job_monitor::config::JobMonitorConfig;

/// A watched scheduled job's check-in: at the end of a run it asks `<MONITOR_CHECK_IN_URL>/<job key>`. The monitor alerts when a
/// check-in does not arrive within a window a little longer than the job's period. Without the setting nothing is sent; a monitor
/// that cannot be reached is logged and never fails the job.
pub struct MonitorCheckInService;

impl MonitorCheckInService {
    pub async fn check_in(job_key: &str) {
        let settings = laravel::config();
        let Some(base) = settings.section::<JobMonitorConfig>().check_in_url.clone() else {
            return;
        };
        let url = format!("{}/{job_key}", base.trim_end_matches('/'));
        // The error is not logged: it carries the address, and the address is a secret.
        if laravel::http::client::get(url)
            .configure_transport(|transport| {
                transport.redirect(laravel::http::client::reqwest::redirect::Policy::none())
            })
            .await
            .is_err()
        {
            crate::log_event!(
                warn,
                "job_monitor.unreachable",
                job = job_key,
                "the monitor could not be reached"
            );
        }
    }
}
