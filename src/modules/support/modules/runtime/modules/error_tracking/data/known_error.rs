use serde::Deserialize;

/// An error that cannot be fixed yet: not reported until `until`, then it alerts again.
#[derive(Clone, Debug, Deserialize)]
pub struct KnownError {
    /// A text the error's message contains.
    pub contains: String,
    pub why: String,
    pub who: String,
    /// `YYYY-MM-DD`: the last day it is left alone.
    pub until: String,
}
