//! The OpenID Connect flow for one provider (an issuer, a client id and a secret). The authorization-code flow with PKCE: the visitor is
//! sent to the provider with a state, a nonce and a challenge kept in the session; the callback is checked against them, the code is traded for tokens at
//! the provider's token endpoint, and the ID token is read (it came straight from the endpoint over TLS, so its signature is not checked, as OpenID
//! Connect Core 3.1.3.7 allows; its issuer, audience, expiry and nonce are). Nothing here logs, returns or puts in an error a secret, a token or a code.

use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::prelude::Session;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use sha2::{Digest, Sha256};

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcGrant, OidcProfile, OidcProviderConfig, OidcProviderError, OidcRefreshOutcome,
};

/// Where the pending login is kept in the session: the state, the nonce and the PKCE verifier. It is used once.
const SESSION_KEY: &str = "oidc_login";
/// How long what the provider says about itself is kept.
const DISCOVERY_LIFETIME_SECONDS: i64 = 600;

#[derive(Clone, Deserialize)]
struct Discovery {
    issuer: String,
    authorization_endpoint: String,
    token_endpoint: String,
    #[serde(default)]
    userinfo_endpoint: Option<String>,
}

#[derive(Serialize, Deserialize)]
struct Pending {
    /// The key of the provider the visitor was sent to: only that provider's callback may finish this sign-in.
    provider: String,
    state: String,
    nonce: String,
    verifier: String,
}

fn discovered() -> &'static Mutex<HashMap<String, (i64, Discovery)>> {
    static KEPT: OnceLock<Mutex<HashMap<String, (i64, Discovery)>>> = OnceLock::new();
    KEPT.get_or_init(|| Mutex::new(HashMap::new()))
}

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcAuthorizationCodeFlowService;

impl OidcAuthorizationCodeFlowService {
    fn failed(what: &str) -> OidcProviderError {
        OidcProviderError::Failed(what.to_owned())
    }

    /// `https://host:port` of an address, and nothing after it.
    fn origin_of(address: &str) -> String {
        let (scheme, rest) = address.split_once("://").unwrap_or(("", address));
        format!("{scheme}://{}", rest.split(['/', '?', '#']).next().unwrap_or_default())
    }

    fn redirect_uri(callback_path: &str) -> String {
        format!("{}{callback_path}", laravel::config().app.url.trim_end_matches('/'))
    }

    async fn discover(provider: &OidcProviderConfig) -> Result<Discovery, OidcProviderError> {
        let now = laravel::now().timestamp().as_second();
        if let Some((at, found)) = discovered()
            .lock()
            .ok()
            .and_then(|held| held.get(&provider.issuer).cloned())
            && now - at < DISCOVERY_LIFETIME_SECONDS
        {
            return Ok(found);
        }
        let address = format!("{}/.well-known/openid-configuration", provider.issuer);
        let response = laravel::http::client::get(address)
            .accept_json()
            .redact_url()
            .configure_transport(|transport| {
                transport.redirect(laravel::http::client::reqwest::redirect::Policy::none())
            })
            .send()
            .await
            .map_err(|_| Self::failed("the provider could not be reached"))?;
        if !response.status().is_success() {
            return Err(Self::failed(
                "the provider has no OpenID Connect configuration at its issuer",
            ));
        }
        let found: Discovery = response
            .json()
            .map_err(|_| Self::failed("the provider's configuration could not be read"))?;
        if found.issuer.trim_end_matches('/') != provider.issuer {
            return Err(Self::failed("the provider's configuration names another issuer"));
        }
        // The secret and the code go only to the issuer's own origin, over https (plain http only where the app does not run in production).
        let origin = Self::origin_of(&provider.issuer);
        let secure = provider.issuer.starts_with("https://") || !laravel::config().app.env.is_production();
        let own = |address: &str| Self::origin_of(address) == origin;
        let endpoints_are_the_issuers = own(&found.authorization_endpoint)
            && own(&found.token_endpoint)
            && found.userinfo_endpoint.as_deref().is_none_or(own);
        if !secure || !endpoints_are_the_issuers {
            return Err(Self::failed(
                "the provider's endpoints are not the issuer's own, over https",
            ));
        }
        if let Ok(mut held) = discovered().lock() {
            *held
                .entry(provider.issuer.clone())
                .or_insert_with(|| (now, found.clone())) = (now, found.clone());
        }
        Ok(found)
    }

    /// Where to send the visitor: the provider's authorization page, with a state, a nonce and a challenge that the session remembers.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn authorize_address(
        session: &Session,
        provider: &OidcProviderConfig,
        callback_path: &str,
    ) -> Result<String, OidcProviderError> {
        if !provider.is_complete() {
            return Err(OidcProviderError::NotConfigured);
        }
        let found = Self::discover(provider).await?;
        let pending = Pending {
            provider: provider.key.clone(),
            state: laravel::str::random(40),
            nonce: laravel::str::random(40),
            verifier: laravel::str::random(64),
        };
        let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(pending.verifier.as_bytes()));
        let mut address = found.authorization_endpoint.clone();
        address.push(if address.contains('?') { '&' } else { '?' });
        let pairs = [
            ("response_type", "code"),
            ("client_id", provider.client_id.as_str()),
            ("redirect_uri", &Self::redirect_uri(callback_path)),
            ("scope", "openid profile email offline_access"),
            ("state", &pending.state),
            ("nonce", &pending.nonce),
            ("code_challenge", &challenge),
            ("code_challenge_method", "S256"),
        ];
        let query = query_string_of(&pairs);
        session.put(SESSION_KEY, pending);
        Ok(format!("{address}{query}"))
    }

    /// Reads who the provider says the person is, once it has sent them back with a code and the state this visitor was sent out with.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn profile(
        session: &Session,
        provider: &OidcProviderConfig,
        callback_path: &str,
        code: Option<&str>,
        state: Option<&str>,
    ) -> Result<OidcProfile, OidcProviderError> {
        if !provider.is_complete() {
            return Err(OidcProviderError::NotConfigured);
        }
        let pending = session.get::<Pending>(SESSION_KEY);
        session.forget(SESSION_KEY);
        let (Some(code), Some(state)) = (code, state) else {
            return Err(OidcProviderError::Denied);
        };
        let Some(pending) = pending.filter(|pending| pending.state == state && pending.provider == provider.key) else {
            return Err(Self::failed(
                "the state does not belong to this visitor and this provider",
            ));
        };
        let found = Self::discover(provider).await?;
        let response = laravel::http::client::post(found.token_endpoint.clone())
            .accept_json()
            .redact_url()
            .configure_transport(|transport| {
                transport.redirect(laravel::http::client::reqwest::redirect::Policy::none())
            })
            .form([
                ("grant_type", "authorization_code"),
                ("code", code),
                ("redirect_uri", &Self::redirect_uri(callback_path)),
                ("client_id", provider.client_id.as_str()),
                ("client_secret", provider.client_secret.as_str()),
                ("code_verifier", pending.verifier.as_str()),
            ])
            .send()
            .await
            .map_err(|_| Self::failed("the provider could not be reached for the tokens"))?;
        if !response.status().is_success() {
            return Err(Self::failed("the provider refused to hand over the tokens"));
        }
        let tokens: Value = response
            .json()
            .map_err(|_| Self::failed("the provider's tokens could not be read"))?;
        let claims = Self::id_token_claims(&tokens, provider, &pending.nonce)?;
        let mut profile = Self::profile_of(&claims, &provider.groups_claim)?;
        profile.grant = tokens["refresh_token"]
            .as_str()
            .filter(|token| !token.is_empty())
            .map(|token| OidcGrant {
                refresh_token: token.to_owned(),
            });
        // The groups (and what is missing) from the user-info endpoint when the ID token does not carry them.
        if (profile.groups.is_empty() || profile.email.is_none())
            && let (Some(endpoint), Some(access)) =
                (found.userinfo_endpoint.as_deref(), tokens["access_token"].as_str())
            && let Ok(response) = laravel::http::client::get(endpoint.to_owned())
                .accept_json()
                .token(access)
                .redact_url()
                .configure_transport(|transport| {
                    transport.redirect(laravel::http::client::reqwest::redirect::Policy::none())
                })
                .send()
                .await
            && response.status().is_success()
            && let Ok(info) = response.json::<Value>()
            && info["sub"].as_str() == Some(profile.subject.as_str())
        {
            let more = Self::profile_of(&info, &provider.groups_claim)?;
            if profile.groups.is_empty() {
                profile.groups = more.groups;
            }
            if profile.email.is_none() {
                profile.email = more.email;
                profile.email_verified = more.email_verified;
            }
            if profile.name.is_none() {
                profile.name = more.name;
            }
        }
        Ok(profile)
    }

    /// The claims of the ID token, after the issuer, the audience, the expiry and the nonce are checked.
    fn id_token_claims(tokens: &Value, provider: &OidcProviderConfig, nonce: &str) -> Result<Value, OidcProviderError> {
        let invalid = || Self::failed("the provider's ID token cannot be trusted");
        let payload = tokens["id_token"]
            .as_str()
            .and_then(|token| token.split('.').nth(1))
            .ok_or_else(invalid)?;
        let claims: Value = URL_SAFE_NO_PAD
            .decode(payload)
            .ok()
            .and_then(|json| serde_json::from_slice(&json).ok())
            .filter(Value::is_object)
            .ok_or_else(invalid)?;
        let issuer_ok = claims["iss"]
            .as_str()
            .is_some_and(|issuer| issuer.trim_end_matches('/') == provider.issuer);
        let audience_ok = match &claims["aud"] {
            Value::String(audience) => audience == &provider.client_id,
            Value::Array(audiences) => audiences.iter().any(|audience| audience == provider.client_id.as_str()),
            _ => false,
        };
        let not_expired = claims["exp"]
            .as_i64()
            .is_some_and(|exp| exp > laravel::now().timestamp().as_second());
        let nonce_ok = claims["nonce"].as_str() == Some(nonce);
        if issuer_ok && audience_ok && not_expired && nonce_ok {
            Ok(claims)
        } else {
            Err(invalid())
        }
    }

    fn profile_of(claims: &Value, groups_claim: &str) -> Result<OidcProfile, OidcProviderError> {
        let subject = claims["sub"]
            .as_str()
            .filter(|subject| !subject.is_empty())
            .ok_or_else(|| Self::failed("the provider did not say who the person is"))?;
        let groups = match &claims[groups_claim] {
            Value::Array(list) => list
                .iter()
                .filter_map(|group| group.as_str().map(str::to_owned))
                .collect(),
            Value::String(one) => one
                .split([',', ' '])
                .filter(|group| !group.is_empty())
                .map(str::to_owned)
                .collect(),
            _ => Vec::new(),
        };
        Ok(OidcProfile {
            subject: subject.to_owned(),
            name: claims["name"]
                .as_str()
                .filter(|name| !name.is_empty())
                .map(str::to_owned),
            email: claims["email"]
                .as_str()
                .filter(|email| !email.is_empty())
                .map(str::to_owned),
            email_verified: matches!(&claims["email_verified"], Value::Bool(true))
                || claims["email_verified"].as_str() == Some("true"),
            groups,
            grant: None,
        })
    }

    /// Asks the provider, with the refresh token it gave at sign-in, whether the person may still sign in. Only a refusal of the token itself ends anything:
    /// a provider that cannot be reached, or answers with an error of its own (a client that is set up wrong), says nothing about the person.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn refresh(
        provider: &OidcProviderConfig,
        refresh_token: &str,
    ) -> OidcRefreshOutcome {
        let Ok(found) = Self::discover(provider).await else {
            return OidcRefreshOutcome::Unknown;
        };
        let Ok(response) = laravel::http::client::post(found.token_endpoint.clone())
            .accept_json()
            .redact_url()
            .configure_transport(|transport| {
                transport.redirect(laravel::http::client::reqwest::redirect::Policy::none())
            })
            .form([
                ("grant_type", "refresh_token"),
                ("refresh_token", refresh_token),
                ("client_id", provider.client_id.as_str()),
                ("client_secret", provider.client_secret.as_str()),
            ])
            .send()
            .await
        else {
            return OidcRefreshOutcome::Unknown;
        };
        let status = response.status();
        let body: Value = response.json().unwrap_or(Value::Null);
        if status.is_success() {
            return OidcRefreshOutcome::Still {
                rotated: body["refresh_token"]
                    .as_str()
                    .filter(|token| !token.is_empty())
                    .map(|token| OidcGrant {
                        refresh_token: token.to_owned(),
                    }),
            };
        }
        // The answers that say the person (or the grant they gave) is not let in any more: the standard ones of a token endpoint.
        let refused = matches!(
            body["error"].as_str(),
            Some("invalid_grant" | "access_denied" | "unauthorized_client")
        );
        if (status.as_u16() == 400 || status.as_u16() == 401 || status.as_u16() == 403) && refused {
            OidcRefreshOutcome::Ended
        } else {
            OidcRefreshOutcome::Unknown
        }
    }
}

/// `?a=b&c=d`-style pairs, percent-encoded.
fn query_string_of(pairs: &[(&str, &str)]) -> String {
    pairs
        .iter()
        .map(|(name, value)| format!("{name}={}", percent_encoded(value)))
        .collect::<Vec<_>>()
        .join("&")
}

fn percent_encoded(value: &str) -> String {
    value
        .bytes()
        .map(|byte| match byte {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => (byte as char).to_string(),
            other => format!("%{other:02X}"),
        })
        .collect()
}
