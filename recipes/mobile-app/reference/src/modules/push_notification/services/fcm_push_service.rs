//! Sends a push through Firebase Cloud Messaging, HTTP v1. Its two calls (trading the service account for an access token, and the
//! message itself) go out through the framework's HTTP client, so tests fake them; they could not be run against Firebase from here.

use std::sync::Mutex;

use base64::Engine;
use base64::engine::general_purpose::{STANDARD, URL_SAFE_NO_PAD};
use laravel::http::client;
use ring::rand::SystemRandom;
use ring::signature::{RSA_PKCS1_SHA256, RsaKeyPair};
use serde::Deserialize;
use serde_json::{Value, json};

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::DeviceKeyPushTarget;
use crate::modules::push_notification::config::PushConfig;
use crate::modules::push_notification::data::PushMessage;

const SCOPE: &str = "https://www.googleapis.com/auth/firebase.messaging";
const DEFAULT_TOKEN_URI: &str = "https://oauth2.googleapis.com/token";

/// The access token Firebase gave, kept until shortly before it ends.
static ACCESS_TOKEN: Mutex<Option<(String, i64)>> = Mutex::new(None);

#[derive(Deserialize)]
struct ServiceAccount {
    client_email: String,
    private_key: String,
    token_uri: Option<String>,
}

pub(in crate::modules::push_notification) struct FcmPushService;

impl FcmPushService {
    /// `Err(Some(device id))` when Firebase no longer knows the token, `Err(None)` for any other failure, which is logged.
    pub(in crate::modules::push_notification) async fn send(
        target: &DeviceKeyPushTarget,
        message: &PushMessage,
    ) -> Result<(), Option<String>> {
        let (project, access_token) = match Self::access().await {
            Ok(access) => access,
            Err(reason) => {
                tracing::error!(reason, "push through Firebase is not usable");
                return Err(None);
            }
        };
        let response = client::post(format!(
            "https://fcm.googleapis.com/v1/projects/{project}/messages:send"
        ))
        .token(access_token)
        .json(Self::payload(target, message))
        .await
        .map_err(|error| {
            tracing::error!(%error, "push to Firebase could not be sent");
            None
        })?;
        if response.successful() {
            return Ok(());
        }
        let body = response.text().into_owned();
        if response.status() == 404 || body.contains("UNREGISTERED") {
            return Err(Some(target.device_id.clone()));
        }
        tracing::error!(status = response.status().as_u16(), "Firebase refused a push");
        Err(None)
    }

    /// The body of one message: a notification the system shows when the app is closed, and the page to open as data, for both platforms.
    pub(in crate::modules::push_notification) fn payload(target: &DeviceKeyPushTarget, message: &PushMessage) -> Value {
        let data = message
            .url
            .as_ref()
            .map_or_else(|| json!({}), |url| json!({ "url": url }));
        json!({
            "message": {
                "token": target.token,
                "notification": { "title": message.title, "body": message.body },
                "data": data,
                "android": { "priority": "HIGH" },
                "apns": { "headers": { "apns-priority": "10" } },
            }
        })
    }

    /// The project id and a valid access token, from the cache or from Firebase.
    async fn access() -> Result<(String, String), String> {
        let (project, account) = {
            let config = laravel::config();
            let settings = config.section::<PushConfig>();
            let json = if settings.fcm_service_account_json.is_empty() {
                std::fs::read_to_string(&settings.fcm_service_account_file).map_err(|_| {
                    "FCM_SERVICE_ACCOUNT_JSON or FCM_SERVICE_ACCOUNT_FILE is not set or unreadable".to_owned()
                })?
            } else {
                settings.fcm_service_account_json.clone()
            };
            if settings.fcm_project_id.is_empty() {
                return Err("FCM_PROJECT_ID is not set".to_owned());
            }
            let account: ServiceAccount = serde_json::from_str(&json)
                .map_err(|_| "the service account is not the JSON Firebase gives".to_owned())?;
            (settings.fcm_project_id.clone(), account)
        };
        let now = laravel::now().timestamp().as_second();
        if let Ok(cached) = ACCESS_TOKEN.lock()
            && let Some((token, until)) = cached.as_ref()
            && *until > now + 60
        {
            return Ok((project, token.clone()));
        }
        let token_uri = account
            .token_uri
            .clone()
            .unwrap_or_else(|| DEFAULT_TOKEN_URI.to_owned());
        let assertion = Self::assertion(&account, &token_uri, now)?;
        let response = client::post(&token_uri)
            .form([
                ("grant_type", "urn:ietf:params:oauth:grant-type:jwt-bearer"),
                ("assertion", assertion.as_str()),
            ])
            .await
            .map_err(|error| format!("Google's token service could not be reached: {error}"))?;
        if !response.successful() {
            return Err(format!(
                "Google's token service refused the service account ({})",
                response.status()
            ));
        }
        let granted: Value = response
            .json()
            .map_err(|_| "Google's token answer was not JSON".to_owned())?;
        let token = granted["access_token"]
            .as_str()
            .ok_or_else(|| "Google's token answer had no access token".to_owned())?
            .to_owned();
        let lifetime = granted["expires_in"].as_i64().unwrap_or(3000);
        if let Ok(mut cached) = ACCESS_TOKEN.lock() {
            *cached = Some((token.clone(), now + lifetime));
        }
        Ok((project, token))
    }

    /// The signed claim (RS256) that trades the service account for an access token.
    fn assertion(account: &ServiceAccount, token_uri: &str, now: i64) -> Result<String, String> {
        let header = URL_SAFE_NO_PAD.encode(json!({ "alg": "RS256", "typ": "JWT" }).to_string());
        let claims = URL_SAFE_NO_PAD.encode(
            json!({
                "iss": account.client_email,
                "scope": SCOPE,
                "aud": token_uri,
                "iat": now,
                "exp": now + 3600,
            })
            .to_string(),
        );
        let signing_input = format!("{header}.{claims}");
        let pem: String = account
            .private_key
            .lines()
            .filter(|line| !line.starts_with("-----"))
            .collect();
        let der = STANDARD
            .decode(pem.trim())
            .map_err(|_| "the service account's private key is not PEM".to_owned())?;
        let key = RsaKeyPair::from_pkcs8(&der)
            .map_err(|_| "the service account's private key is not a usable RSA key".to_owned())?;
        let mut signature = vec![0; key.public().modulus_len()];
        key.sign(
            &RSA_PKCS1_SHA256,
            &SystemRandom::new(),
            signing_input.as_bytes(),
            &mut signature,
        )
        .map_err(|_| "the service account's key could not sign".to_owned())?;
        Ok(format!("{signing_input}.{}", URL_SAFE_NO_PAD.encode(signature)))
    }
}

#[cfg(test)]
mod tests {
    use super::FcmPushService;
    use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key::DeviceKeyPushTarget;
    use crate::modules::push_notification::data::PushMessage;

    #[test]
    fn a_message_carries_what_to_show_and_where_a_tap_goes() {
        let target = DeviceKeyPushTarget {
            device_id: "d1".into(),
            platform: "ios".into(),
            token: "token-1".into(),
        };
        let message = PushMessage {
            title: "Hello".into(),
            body: "A car was added".into(),
            url: Some("/mobile/app/cars".into()),
        };
        let payload = FcmPushService::payload(&target, &message);
        assert_eq!(payload["message"]["token"], "token-1");
        assert_eq!(payload["message"]["notification"]["title"], "Hello");
        assert_eq!(payload["message"]["data"]["url"], "/mobile/app/cars");
    }
}
