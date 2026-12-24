/// What the sign-in page needs of a provider: its label and where its button leads.
#[derive(Clone, Debug)]
pub struct OidcProviderButton {
    pub label: String,
    pub href: String,
}
