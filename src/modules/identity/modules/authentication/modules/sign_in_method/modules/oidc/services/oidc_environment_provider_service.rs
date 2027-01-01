use laravel::config::{Config, Env};
use laravel::foundation::ServiceProvider;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::config::OidcEnvironmentProviders;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderConfig, OidcProviderFields, OidcProviderSource,
};

/// Reads the providers the deployment sets, once, at start. `OIDC_PROVIDERS` is a comma list of short keys the deployment chooses (`staff,partners`); each key
/// has its own variables: `OIDC_<KEY>_NAME` (the button's label), `_ISSUER`, `_CLIENT_ID`, `_CLIENT_SECRET`, `_GROUPS_CLAIM`, `_ADMIN_GROUP`, `_EMAIL_DOMAINS` (comma list) and `_ACTIVE` (on unless `false`) and `_TRUST_EMAIL` (off unless `true`: the provider's addresses are taken as theirs although its `email_verified` claim does not say so). A secret may
/// instead end in `_FILE` and name a mounted file. Nothing of them is written to the database. A key is never renamed once people have signed in with it.
pub struct OidcEnvironmentProviderService;

impl OidcEnvironmentProviderService {
    fn text(env: &Env, name: &str) -> String {
        env.get::<String>(name).unwrap_or_default().trim().to_owned()
    }

    /// A switch: on unless the variable says `false`, `0`, `no` or `off`.
    fn flag(env: &Env, name: &str) -> bool {
        !matches!(
            Self::text(env, name).to_lowercase().as_str(),
            "false" | "0" | "no" | "off"
        )
    }

    /// A switch that is off unless the variable says it is on.
    fn flag_off_unless_true(env: &Env, name: &str) -> bool {
        matches!(
            Self::text(env, name).to_lowercase().as_str(),
            "true" | "1" | "yes" | "on"
        )
    }

    /// A secret from its variable, or from the file the variable's `_FILE` twin names.
    fn secret(env: &Env, name: &str) -> String {
        let direct = Self::text(env, name);
        if !direct.is_empty() {
            return direct;
        }
        let path = Self::text(env, &format!("{name}_FILE"));
        if path.is_empty() {
            return String::new();
        }
        std::fs::read_to_string(&path)
            .map(|content| content.trim().to_owned())
            .unwrap_or_else(|error| {
                let variable = format!("{name}_FILE");
                crate::log_event!(warn, "oidc.secret_file_unreadable", variable, %error, "the secret file named by the variable could not be read");
                String::new()
            })
    }
}

impl ServiceProvider for OidcEnvironmentProviderService {
    fn config(&self, config: &mut Config, env: &Env) {
        let providers = env
            .get::<String>("OIDC_PROVIDERS")
            .unwrap_or_default()
            .split(',')
            .map(str::trim)
            .filter(|key| !key.is_empty())
            .filter_map(|key| {
                if !OidcProviderConfig::is_valid_key(key) {
                    crate::log_event!(
                        warn,
                        "oidc.provider_key_invalid",
                        key,
                        "the key is not lowercase words joined with underscores: it is left out"
                    );
                    return None;
                }
                let upper_key = key.to_uppercase();
                let name = |part: &str| format!("OIDC_{upper_key}_{part}");
                let groups_claim = Self::text(env, &name("GROUPS_CLAIM"));
                Some(OidcProviderConfig {
                    key: key.to_owned(),
                    label: Some(Self::text(env, &name("NAME")))
                        .filter(|label| !label.is_empty())
                        .unwrap_or_else(|| key.to_owned()),
                    issuer: Self::text(env, &name("ISSUER")).trim_end_matches('/').to_owned(),
                    client_id: Self::text(env, &name("CLIENT_ID")),
                    client_secret: Self::secret(env, &name("CLIENT_SECRET")),
                    groups_claim: if groups_claim.is_empty() {
                        "groups".to_owned()
                    } else {
                        groups_claim
                    },
                    admin_group: Self::text(env, &name("ADMIN_GROUP")),
                    email_domains: OidcProviderFields::checked_domains(Some(&Self::text(env, &name("EMAIL_DOMAINS"))))
                        .unwrap_or_else(|_| {
                            crate::log_event!(
                                warn,
                                "oidc.email_domains_invalid",
                                key,
                                "the email domains of the provider are not domain names, so none is used: set OIDC_<KEY>_EMAIL_DOMAINS to a comma list of names such as example.com"
                            );
                            Vec::new()
                        }),
                    active: Self::flag(env, &name("ACTIVE")),
                    trust_email: Self::flag_off_unless_true(env, &name("TRUST_EMAIL")),
                    source: OidcProviderSource::Deployment,
                    overridden: false,
                })
            })
            .collect();
        let fake_name = Some(
            env.get::<String>("OIDC_FAKE_NAME")
                .unwrap_or_default()
                .trim()
                .to_owned(),
        )
        .filter(|name| !name.is_empty());
        let fake_domains = OidcProviderFields::checked_domains(Some(
            env.get::<String>("OIDC_FAKE_EMAIL_DOMAINS").unwrap_or_default().trim(),
        ))
        .unwrap_or_default();
        config.set(OidcEnvironmentProviders {
            providers,
            fake_name,
            fake_domains,
        });
    }
}
