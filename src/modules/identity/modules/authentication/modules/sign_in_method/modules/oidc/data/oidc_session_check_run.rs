/// What one run of the session check did, in numbers of people.
#[derive(Debug, Default, PartialEq, Eq)]
pub struct OidcSessionCheckRun {
    /// People the provider was asked about and who may still sign in.
    pub still_let_in_count: u64,
    /// People the provider no longer lets in, whose sessions through it ended.
    pub ended_count: u64,
    /// People the provider gave no answer about (it could not be reached, or answered with an error of its own): asked again at the next run.
    pub unknown_count: u64,
    /// People whose token was dropped without asking: they have no session through the provider any more.
    pub forgotten_count: u64,
}
