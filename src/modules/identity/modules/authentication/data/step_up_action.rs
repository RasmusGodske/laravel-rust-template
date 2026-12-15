/// The sensitive actions that ask the person to verify it is them first. How fresh a verification must be for each is in `SignInRules`.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum StepUpAction {
    /// Adding, renaming or removing a way to sign in or a factor.
    ChangeFactors,
    /// An admin resetting someone's factors.
    ResetFactors,
}
