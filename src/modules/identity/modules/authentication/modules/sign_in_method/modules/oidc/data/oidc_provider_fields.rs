/// What a provider's page may set, checked and trimmed: everything but the key. The secret is `None` when it is to be left as it is.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderFields
{
    pub label: String,
    pub issuer: String,
    pub client_id: String,
    pub client_secret: Option<String>,
    pub groups_claim: String,
    pub admin_group: String,
    pub email_domains: Vec<String>,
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

    /// `https://host:port` of an address, and nothing after it: the place a secret may be sent to.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn origin_of(
        address: &str,
    ) -> String {
        let (scheme, rest) = address.split_once("://").unwrap_or(("", address));
        format!(
            "{scheme}://{}",
            rest.split(['/', '?', '#']).next().unwrap_or_default().to_lowercase()
        )
    }

    /// The email domains a person typed (separated by commas, spaces or lines; an `@` in front is allowed), each lowercase and a name of dots and letters, digits
    /// or hyphens; the same one twice counts once. The error is the translation key of what to tell the person.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn checked_domains(
        typed: Option<&str>,
    ) -> Result<Vec<String>, &'static str> {
        let mut domains: Vec<String> = Vec::new();
        for part in typed.unwrap_or_default().split([',', ' ', '\n', ';']) {
            let domain = part.trim().trim_start_matches('@').to_lowercase();
            if domain.is_empty() {
                continue;
            }
            let labels: Vec<&str> = domain.split('.').collect();
            let valid = labels.len() >= 2
                && labels.iter().all(|label| {
                    !label.is_empty()
                        && !label.starts_with('-')
                        && !label.ends_with('-')
                        && label
                            .chars()
                            .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit() || c == '-')
                });
            if !valid {
                return Err("identity-authentication-sign-in-method-oidc-provider-invalid-email-domains");
            }
            if !domains.contains(&domain) {
                domains.push(domain);
            }
        }
        Ok(domains)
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
