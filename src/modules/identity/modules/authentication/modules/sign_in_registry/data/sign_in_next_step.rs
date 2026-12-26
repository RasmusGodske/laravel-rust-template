/// What a method says should happen next for an address typed on the sign-in page, when it has an opinion.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum SignInNextStep {
    /// Send the person to an address now (a provider that owns the address's email domain).
    Redirect(String),
}
