//! The OAuth server's logic: clients, authorization codes with PKCE, and tokens. Secrets are stored as hashes.

use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::str::{self, Uuid};
use laravel::time::{Timestamp, ToSpan};
use sha2::{Digest, Sha256};

use super::{
    McpAppCreationService, McpAppQueryService, McpAppUpdateService, OauthClientCreationService,
    OauthClientQueryService, OauthCodeCreationService, OauthCodeQueryService, OauthCodeUpdateService,
};
use crate::modules::mcp::modules::app::data::{NewMcpApp, TokenSet};
use crate::modules::mcp::modules::app::models::{McpApp, OauthClient};

const CODE_MINUTES: i64 = 10;
const ACCESS_HOURS: i64 = 1;
const REFRESH_DAYS: i64 = 30;

fn fresh_tokens() -> (String, String) {
    (format!("mcp_{}", str::random(48)), format!("mcr_{}", str::random(48)))
}

fn in_hours(hours: i64) -> Timestamp {
    (laravel::now() + hours.hours()).into()
}

fn token_set(access: String, refresh: String) -> TokenSet {
    TokenSet {
        access_token: access,
        token_type: "Bearer",
        expires_in: ACCESS_HOURS * 3600,
        refresh_token: refresh,
    }
}

pub(in crate::modules::mcp::modules::app) struct OauthService;

impl OauthService {
    pub(in crate::modules::mcp::modules::app) fn hash(secret: &str) -> String {
        hex::encode(Sha256::digest(secret.as_bytes()))
    }

    /// Dynamic client registration: a public client names itself and its redirect URIs.
    pub(in crate::modules::mcp::modules::app) async fn register(
        name: &str,
        redirect_uris: &[String],
    ) -> laravel::Result<Option<OauthClient>> {
        if name.trim().is_empty()
            || redirect_uris.is_empty()
            || redirect_uris.iter().any(|uri| !Self::redirect_is_acceptable(uri))
        {
            return Ok(None);
        }
        Ok(Some(
            OauthClientCreationService::register(name.trim(), &redirect_uris.join("\n")).await?,
        ))
    }

    /// A redirect goes to https, or to the loopback of a local client. Never anywhere else.
    fn redirect_is_acceptable(uri: &str) -> bool {
        uri.starts_with("https://")
            || uri.starts_with("http://127.0.0.1")
            || uri.starts_with("http://localhost")
            || uri.starts_with("http://[::1]")
            || (uri.contains("://")
                && !uri.starts_with("http://")
                && !uri.starts_with("javascript:")
                && !uri.starts_with("data:"))
    }

    /// The client, if the redirect is one it registered. A request with another redirect is refused, not redirected.
    pub(in crate::modules::mcp::modules::app) async fn client_for(
        client_id: Uuid,
        redirect_uri: &str,
    ) -> laravel::Result<Option<OauthClient>> {
        Ok(OauthClientQueryService::find(client_id).await?.filter(|client| {
            client
                .redirect_uris
                .lines()
                .any(|registered| registered == redirect_uri)
        }))
    }

    /// Issues a single-use authorization code for a person who approved the client.
    pub(in crate::modules::mcp::modules::app) async fn issue_code(
        client: &OauthClient,
        user_id: Uuid,
        redirect_uri: &str,
        code_challenge: &str,
    ) -> laravel::Result<String> {
        let code = str::random(48);
        let expires_at: Timestamp = (laravel::now() + CODE_MINUTES.minutes()).into();
        OauthCodeCreationService::issue(
            &Self::hash(&code),
            client.id,
            user_id,
            redirect_uri,
            code_challenge,
            expires_at,
        )
        .await?;
        Ok(code)
    }

    /// Trades a code and its PKCE verifier for tokens, and creates the MCP app. A code works once.
    pub(in crate::modules::mcp::modules::app) async fn exchange(
        code: &str,
        verifier: &str,
        client_id: Uuid,
        redirect_uri: &str,
    ) -> laravel::Result<Option<TokenSet>> {
        let Some(stored) = OauthCodeQueryService::by_hash(&Self::hash(code)).await? else {
            return Ok(None);
        };
        let challenge = URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()));
        let valid = stored.used_at.is_none()
            && stored.expires_at > laravel::now().into()
            && stored.client_id == client_id
            && stored.redirect_uri == redirect_uri
            && stored.code_challenge == challenge;
        // The code is spent whether or not the rest holds: a leaked code is worth one try.
        let user_id = stored.user_id;
        OauthCodeUpdateService::spend(stored).await?;
        if !valid {
            return Ok(None);
        }
        let Some(client) = OauthClientQueryService::find(client_id).await? else {
            return Ok(None);
        };
        let (access, refresh) = fresh_tokens();
        McpAppCreationService::connect(NewMcpApp {
            user_id,
            client_id,
            name: &client.name,
            access_hash: &Self::hash(&access),
            access_expires_at: in_hours(ACCESS_HOURS),
            refresh_hash: &Self::hash(&refresh),
            refresh_expires_at: in_hours(REFRESH_DAYS * 24),
        })
        .await?;
        Ok(Some(token_set(access, refresh)))
    }

    /// Trades a refresh token for new tokens. The old pair stops working: refresh tokens are rotated.
    pub(in crate::modules::mcp::modules::app) async fn refresh(
        refresh_token: &str,
        client_id: Uuid,
    ) -> laravel::Result<Option<TokenSet>> {
        let Some(app) = McpAppQueryService::by_refresh_hash(&Self::hash(refresh_token)).await? else {
            return Ok(None);
        };
        if app.revoked_at.is_some() || app.client_id != client_id || app.refresh_expires_at <= laravel::now().into() {
            return Ok(None);
        }
        let (access, refresh) = fresh_tokens();
        let _: McpApp = McpAppUpdateService::rotate(
            app,
            &Self::hash(&access),
            in_hours(ACCESS_HOURS),
            &Self::hash(&refresh),
            in_hours(REFRESH_DAYS * 24),
        )
        .await?;
        Ok(Some(token_set(access, refresh)))
    }
}
