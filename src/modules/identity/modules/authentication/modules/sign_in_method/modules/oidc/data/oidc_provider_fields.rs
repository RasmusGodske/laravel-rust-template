/// What a provider's page may set, checked and trimmed: everything but the key. The secret is `None` when it is to be left as it is.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderFields
{
    pub label: String,
    pub issuer: String,
    pub client_id: String,
    pub client_secret: Option<String>,
    pub groups_claim: String,
    pub admin_group: String,
    pub active: bool,
}

impl OidcProviderFields {
    /// The issuer is a web address; its trailing slash is not part of it. The error is the translation key of what to tell the person.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn checked_issuer(
        issuer: &str,
    ) -> Result<String, &'static str> {
        let issuer = issuer.trim();
        if (issuer.starts_with("https://") || issuer.starts_with("http://")) && !issuer.contains(char::is_whitespace) {
            Ok(issuer.trim_end_matches('/').to_owned())
        } else {
            Err("identity-authentication-sign-in-method-oidc-provider-invalid-issuer")
        }
    }

    /// The claim that holds groups: what the person typed, or `groups`.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn groups_claim_of(
        typed: Option<&str>,
    ) -> String {
        let claim = typed.unwrap_or_default().trim();
        if claim.is_empty() {
            "groups".to_owned()
        } else {
            claim.to_owned()
        }
    }
}
