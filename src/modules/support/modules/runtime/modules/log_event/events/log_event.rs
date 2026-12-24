/// Writes one log line under a stable name: `log_event!(warn, "project.sync_failed", project = %id, "the reason is on the project");`
///
/// The level is `error` (someone has to act), `warn` (something unusual that was handled), `info` (a decision and its outcome) or `debug` (development only). The name
/// is a string literal, `<module>.<what_happened>`; the check `log-events` holds the first part to the module the line is written in. Details are fields.
#[macro_export]
macro_rules! log_event {
    ($level:ident, $event:literal $(, $($rest:tt)*)?) => {
        ::tracing::$level!(event = $event $(, $($rest)*)?)
    };
}
