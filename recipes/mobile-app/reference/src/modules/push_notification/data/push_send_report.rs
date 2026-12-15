/// How a send ended. `disabled` means nothing was attempted because no sender is configured.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct PushSendReport {
    pub sent: usize,
    pub failed: usize,
    pub disabled: bool,
    /// Phones whose token the sender no longer knows.
    pub stale_device_ids: Vec<String>,
}
