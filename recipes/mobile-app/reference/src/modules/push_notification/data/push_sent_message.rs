use super::PushMessage;

/// What the fake kept: the token it was "sent" to and the message.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PushSentMessage {
    pub token: String,
    pub message: PushMessage,
}
