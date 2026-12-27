use super::SignInRegistryPage;

/// How the settings overview shows a method.
#[derive(Clone, Debug)]
pub struct SignInRegistrySetting {
    pub label: String,
    /// What the method is, in a person's words (the Security page lists the ways to sign in with this beside each).
    pub description: String,
    /// The method's own page, when it has real settings of its own.
    pub page: Option<SignInRegistryPage>,
    /// For a method that is on by a rule of its own: what to say beside its link while it is on, and while it is off.
    pub description_when_on: Option<String>,
    pub description_when_off: Option<String>,
}
