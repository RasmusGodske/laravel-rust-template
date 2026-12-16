use laravel::config::Section;

/// Where a watched scheduled job checks in. Without the address nothing is sent.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::support::modules::runtime::modules::job_monitor) struct JobMonitorConfig {
    /// Where a watched scheduled job checks in at the end of each run (`<url>/<job key>`). Unset: no check-ins are sent.
    #[env("MONITOR_CHECK_IN_URL")]
    pub check_in_url: Option<String>,
}
