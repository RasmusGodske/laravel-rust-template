use serde::Deserialize;

/// An error that cannot be fixed yet: not reported until `until`, then it alerts again.
#[derive(Clone, Debug, Deserialize)]
pub struct KnownError {
    /// A text the error's message contains.
    pub contains: String,
    #[cfg_attr(
        not(feature = "dev-tools"),
        expect(
            dead_code,
            reason = "read by the tests and the known-errors check; kept for the people who read the list"
        )
    )]
    pub why: String,
    #[cfg_attr(
        not(feature = "dev-tools"),
        expect(
            dead_code,
            reason = "read by the tests and the known-errors check; kept for the people who read the list"
        )
    )]
    pub who: String,
    /// `YYYY-MM-DD`: the last day it is left alone.
    pub until: String,
}
