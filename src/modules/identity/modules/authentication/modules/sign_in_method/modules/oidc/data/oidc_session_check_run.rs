/// What one run did.
#[derive(Debug, PartialEq, Eq)]
pub struct OidcSessionCheckRun {
    /// People the provider was asked about and who may still sign in.
    pub still_let_in: u64,
    /// People the provider no longer lets in, whose sessions through it ended.
    pub ended: u64,
    /// People the provider gave no answer about (it could not be reached, or answered with an error of its own): asked again at the next run.
    pub unknown: u64,
}
