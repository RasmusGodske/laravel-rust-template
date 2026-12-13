//! The MCP space: an MCP client signs in through the browser with the OAuth flow, calls Car's tools, and every
//! entry it makes names the app as performer and the person as principal. A service account uses its token.

mod modules;

use app::modules::activity::ActivityQueryOnBehalfService;
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::api_token::{ApiTokenCreationOnBehalfService, ApiTokenInput};
use app::modules::identity::modules::service_account::{ServiceAccountCreationOnBehalfService, ServiceAccountInput};
use app::modules::identity::modules::testing::user_with_password;
use app::modules::support::modules::testing::modules::mcp_client::mcp;
use laravel::testing::prelude::*;
use serde_json::{Value, json};

fn car_input() -> Value {
    json!({ "name": "name", "arguments": { "name": "Wagon", "make": "Volvo", "model_year": 1998 } })
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_unauthenticated_call_is_refused_with_a_challenge(app: Application) {
    let refused = app
        .post("/api/mcp")
        .header("accept", "application/json, text/event-stream")
        .json(json!({ "jsonrpc": "2.0", "id": 1, "method": "tools/list" }))
        .await;
    refused.assert_unauthorized();
    refused.assert_header_contains("www-authenticate", "resource_metadata");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_service_account_calls_the_same_tools_with_its_token_and_is_logged_as_principal(
    app: Application,
) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let account = ServiceAccountCreationOnBehalfService::new(&admin)
        .create(serde_json::from_value::<ServiceAccountInput>(
            json!({ "name": "Importer" }),
        )?)
        .await
        .unwrap();
    let token = ApiTokenCreationOnBehalfService::new(&admin)
        .create(ApiTokenInput {
            name: "importer".into(),
            expires_in_days: 7,
            service_account_id: Some(account.id.parse().unwrap()),
        })
        .await
        .unwrap();
    let created = mcp(
        &app,
        &token.secret,
        "tools/call",
        json!({ "name": "create-car", "arguments": car_input()["arguments"] }),
    )
    .await;
    created.assert_ok();

    let rows = ActivityQueryOnBehalfService::new(&admin)
        .done_by_performer(&token.token.id)
        .await?;
    let entry = rows
        .iter()
        .find(|row| row.event_key == "car.created")
        .expect("an entry");
    assert_eq!(entry.principal_kind, "service_account");
    assert_eq!(entry.principal_id.as_deref(), Some(account.id.as_str()));
    assert_eq!(entry.performer_kind, "api_token");
    Ok(())
}
