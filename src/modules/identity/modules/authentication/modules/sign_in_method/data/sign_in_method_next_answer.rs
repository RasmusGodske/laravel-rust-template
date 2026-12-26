/// What the first step of the sign-in page answers.
#[derive(Clone, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) enum SignInMethodNextAnswer {
    /// Go to this address now (a provider that owns the address's domain).
    GoTo(String),
    /// Go on to the ways that take the address.
    ChooseAWay,
}
