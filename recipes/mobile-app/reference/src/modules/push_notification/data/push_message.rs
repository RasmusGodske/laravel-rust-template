/// What the person sees, and where a tap goes: a path on the app's own site, never another address.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PushMessage {
    pub title: String,
    pub body: String,
    pub url: Option<String>,
}
