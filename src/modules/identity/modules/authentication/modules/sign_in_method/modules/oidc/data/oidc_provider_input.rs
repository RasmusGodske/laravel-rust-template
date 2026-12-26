/// What the page sends to add or change a provider. A secret sent empty is left as it is; the key is only read when a provider is added, and is never
/// changed after: people's links hang on it.
#[laravel::input]
#[validate(anyone)]
pub struct OidcProviderInput {
    #[validate(max_length(32))]
    pub key: Option<String>,
    #[validate(required, max_length(80))]
    pub label: String,
    #[validate(required, max_length(500))]
    pub issuer: String,
    #[validate(required, max_length(500))]
    pub client_id: String,
    #[validate(max_length(2000))]
    pub client_secret: Option<String>,
    #[validate(max_length(200))]
    pub groups_claim: Option<String>,
    #[validate(max_length(500))]
    pub admin_group: Option<String>,
    #[validate(max_length(1000))]
    pub email_domains: Option<String>,
    /// Whether the provider is in use. Left out when a provider is added: it is then active.
    pub active: Option<bool>,
}
