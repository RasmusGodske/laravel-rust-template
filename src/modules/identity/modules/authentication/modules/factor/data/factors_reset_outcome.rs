/// What a reset did.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct FactorsResetOutcome {
    /// How many factors were retired.
    pub retired: usize,
}
