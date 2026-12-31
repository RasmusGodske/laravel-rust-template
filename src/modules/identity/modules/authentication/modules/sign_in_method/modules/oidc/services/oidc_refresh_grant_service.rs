use serde_json::Value;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderConfig, OidcRefreshOutcome, OidcRefreshTokenValue,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcAuthorizationCodeFlowService;

/// Asking a provider again, later and for nobody who is here, whether a person may still sign in: the refresh-token grant. The sign-in itself is the authorization
/// code flow, which this only borrows the provider's address book from.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshGrantService;

impl OidcRefreshGrantService {
    /// Asks the provider, with the refresh token it gave at sign-in, whether the person may still sign in. Only a refusal of the token itself ends anything:
    /// a provider that cannot be reached, or answers with an error of its own (a client that is set up wrong), says nothing about the person.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn ask(
        provider: &OidcProviderConfig,
        refresh_token: &str,
    ) -> OidcRefreshOutcome {
        let Ok(token_endpoint) = OidcAuthorizationCodeFlowService::token_endpoint_of(provider).await else {
            return OidcRefreshOutcome::Unknown;
        };
        let Ok(response) = laravel::http::client::post(token_endpoint)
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
            return OidcRefreshOutcome::StillLetIn {
                new_token: body["refresh_token"]
                    .as_str()
                    .filter(|token| !token.is_empty())
                    .map(|token| OidcRefreshTokenValue {
                        value: token.to_owned(),
                    }),
            };
        }
        // The answers that say the person (or the grant they gave) is not let in any more. `unauthorized_client` is not one: it says this client may not use
        // refresh tokens (its setup), which is nothing about the person (RFC 6749 section 5.2).
        let refused = matches!(body["error"].as_str(), Some("invalid_grant" | "access_denied"));
        if (status.as_u16() == 400 || status.as_u16() == 401 || status.as_u16() == 403) && refused {
            OidcRefreshOutcome::Ended
        } else {
            OidcRefreshOutcome::Unknown
        }
    }
}
