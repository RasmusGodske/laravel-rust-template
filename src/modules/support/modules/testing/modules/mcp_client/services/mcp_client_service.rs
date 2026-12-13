use super::super::data::{REDIRECT, VERIFIER};
use base64::Engine;
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use laravel::testing::TestResponse;
use laravel::testing::prelude::*;
use serde_json::{Value, json};
use sha2::{Digest, Sha256};

pub fn challenge(verifier: &str) -> String {
    URL_SAFE_NO_PAD.encode(Sha256::digest(verifier.as_bytes()))
}

pub async fn register(app: &Application) -> String {
    let response = app
        .post("/api/oauth/register")
        .json(json!({ "client_name": "Example client", "redirect_uris": [REDIRECT] }))
        .await;
    response.assert_created();
    response.json()["client_id"].as_str().unwrap().to_owned()
}

pub fn query_of(location: &str, key: &str) -> Option<String> {
    let query = location.split_once('?')?.1;
    query
        .split('&')
        .find_map(|pair| pair.strip_prefix(&format!("{key}=")).map(str::to_owned))
}

/// Walks the browser flow as a signed-in person: asks, approves, and trades the code for tokens.
pub async fn connect(app: &Application, session: &TestResponse, client_id: &str) -> Value {
    let url = format!(
        "/app/oauth/authorize?client_id={client_id}&redirect_uri={REDIRECT}&response_type=code&code_challenge={}&code_challenge_method=S256&state=xyz",
        challenge(VERIFIER)
    );
    app.get(&url).with_cookies_from(session).await.assert_ok();
    let decision = app
        .post("/app/oauth/authorize")
        .with_cookies_from(session)
        .form([
            ("client_id", client_id),
            ("redirect_uri", REDIRECT),
            ("code_challenge", &challenge(VERIFIER)),
            ("state", "xyz"),
            ("approve", "true"),
        ])
        .await;
    let location = decision
        .header("x-inertia-location")
        .or_else(|| decision.header("location"))
        .expect("a redirect to the client")
        .to_owned();
    assert!(location.starts_with(REDIRECT), "{location}");
    assert_eq!(query_of(&location, "state").as_deref(), Some("xyz"));
    let code = query_of(&location, "code").expect("a code");
    let tokens = app
        .post("/api/oauth/token")
        .form([
            ("grant_type", "authorization_code"),
            ("client_id", client_id),
            ("code", &code),
            ("code_verifier", VERIFIER),
            ("redirect_uri", REDIRECT),
        ])
        .await;
    tokens.assert_ok();
    tokens.json()
}

pub async fn mcp(app: &Application, token: &str, method: &str, params: Value) -> TestResponse {
    app.post("/api/mcp")
        .token(token)
        .header("accept", "application/json, text/event-stream")
        .json(json!({ "jsonrpc": "2.0", "id": 1, "method": method, "params": params }))
        .await
}
