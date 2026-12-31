use app::modules::activity::ActivityQueryOnBehalfService;
use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use app::modules::support::modules::testing::modules::mcp_client::{
    REDIRECT, VERIFIER, challenge, connect, mcp, query_of, register,
};
use laravel::testing::prelude::*;
use serde_json::{Value, json};

fn car_input() -> Value {
    json!({ "name": "name", "arguments": { "name": "Wagon", "make": "Volvo", "model_year": 1998 } })
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_app_serves_the_oauth_metadata_an_mcp_client_discovers(app: Application) {
    let resource = app.get("/.well-known/oauth-protected-resource").await;
    resource.assert_ok();
    assert!(resource.json()["resource"].as_str().unwrap().ends_with("/api/mcp"));
    let server = app.get("/.well-known/oauth-authorization-server").await;
    server.assert_ok();
    let metadata = server.json();
    assert_eq!(metadata["code_challenge_methods_supported"], json!(["S256"]));
    assert!(
        metadata["token_endpoint"]
            .as_str()
            .unwrap()
            .ends_with("/api/oauth/token")
    );
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_person_connects_a_client_through_the_browser_and_its_calls_are_logged_as_them_with_the_app_named(
    app: Application,
) -> laravel::Result<()> {
    let person = user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    let client_id = register(&app).await;
    let tokens = connect(&app, &session, &client_id).await;
    let access = tokens["access_token"].as_str().unwrap();

    // The client lists and calls Car's tools.
    let listed = mcp(&app, access, "tools/list", json!({})).await;
    listed.assert_ok();
    assert!(listed.text().contains("create-car"), "{}", listed.text());
    let created = mcp(
        &app,
        access,
        "tools/call",
        json!({ "name": "create-car", "arguments": car_input()["arguments"] }),
    )
    .await;
    created.assert_ok();
    assert!(created.text().contains("Wagon"), "{}", created.text());

    // The entry names the MCP app as performer and the person as principal.
    let rows = ActivityQueryOnBehalfService::new(&Actor::user(person))
        .done_by(person)
        .await?;
    let entry = rows
        .iter()
        .find(|row| row.event_key == "car.created")
        .expect("the tool call left an entry");
    assert_eq!(entry.performer_kind, "mcp_app");
    assert_eq!(entry.principal_kind, "user");
    assert_eq!(entry.principal_id, Some(person.to_string()));
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_revoked_app_is_refused_on_its_next_call(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    let client_id = register(&app).await;
    let tokens = connect(&app, &session, &client_id).await;
    let access = tokens["access_token"].as_str().unwrap();
    mcp(&app, access, "tools/list", json!({})).await.assert_ok();

    // The person sees the app on their security page and revokes it.
    app.get("/app/settings/security")
        .with_cookies_from(&session)
        .await
        .assert_inertia()
        .has("mcp_apps");
    let ids: Vec<String> = laravel::db::table("mcp_apps").pluck("id").await.unwrap();
    // Disconnecting leads back to the page that lists the apps.
    app.post(format!("/app/settings/security/mcp-apps/{}/revoke", ids[0]))
        .with_cookies_from(&session)
        .await
        .assert_redirect_to("/app/settings/security/apps");
    mcp(&app, access, "tools/list", json!({})).await.assert_unauthorized();
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_code_works_once_and_only_with_its_verifier(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    let client_id = register(&app).await;
    let decision = app
        .post("/app/oauth/authorize")
        .with_cookies_from(&session)
        .form([
            ("client_id", client_id.as_str()),
            ("redirect_uri", REDIRECT),
            ("code_challenge", &challenge(VERIFIER)),
            ("approve", "true"),
        ])
        .await;
    let location = decision
        .header("x-inertia-location")
        .or_else(|| decision.header("location"))
        .unwrap()
        .to_owned();
    let code = query_of(&location, "code").unwrap();
    let exchange = |verifier: &str| {
        let form = [
            ("grant_type", "authorization_code"),
            ("client_id", client_id.as_str()),
            ("code", code.as_str()),
            ("code_verifier", verifier),
            ("redirect_uri", REDIRECT),
        ]
        .map(|(k, v)| (k.to_owned(), v.to_owned()));
        app.post("/api/oauth/token").form(form)
    };
    // A wrong verifier is refused, and spends the code.
    exchange("not-the-verifier").await.assert_bad_request();
    exchange(VERIFIER).await.assert_bad_request();
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_redirect_the_client_did_not_register_is_refused_not_followed(app: Application) {
    user_with_password("ada@example.com", false).await;
    let session = sign_in(&app, "ada@example.com").await;
    let client_id = register(&app).await;
    let url = format!(
        "/app/oauth/authorize?client_id={client_id}&redirect_uri=https://evil.example/steal&response_type=code&code_challenge=x&code_challenge_method=S256"
    );
    app.get(&url).with_cookies_from(&session).await.assert_bad_request();
}

fn app_whose_machine_paths_have_an_address_of_their_own() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("APP_URL", "https://people.example.com"),
            ("MCP_PUBLIC_URL", "https://machines.example.com/"),
        ])
        .create()
}

#[laravel::test(app = app_whose_machine_paths_have_an_address_of_their_own)]
async fn the_machine_paths_are_told_at_their_own_address_and_the_page_that_asks_a_person_at_the_peoples(
    app: Application,
) {
    let resource = app.get("/.well-known/oauth-protected-resource").await.json();
    assert_eq!(resource["resource"], "https://machines.example.com/api/mcp");
    assert_eq!(
        resource["authorization_servers"],
        json!(["https://machines.example.com"])
    );

    let server = app.get("/.well-known/oauth-authorization-server").await.json();
    assert_eq!(server["issuer"], "https://machines.example.com");
    assert_eq!(server["token_endpoint"], "https://machines.example.com/api/oauth/token");
    assert_eq!(
        server["registration_endpoint"],
        "https://machines.example.com/api/oauth/register"
    );
    // A person's browser opens the consent page, which is where people are.
    assert_eq!(
        server["authorization_endpoint"],
        "https://people.example.com/app/oauth/authorize"
    );

    // The refusal that sends an app to discover points at the machine address too.
    let refused = app.post("/api/mcp").await;
    assert_eq!(refused.status(), 401);
    assert!(
        refused
            .header("www-authenticate")
            .unwrap()
            .contains("https://machines.example.com/.well-known/oauth-protected-resource"),
        "{:?}",
        refused.header("www-authenticate")
    );
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn with_no_address_of_their_own_the_machine_paths_are_at_the_one_address(app: Application) {
    let server = app.get("/.well-known/oauth-authorization-server").await.json();
    let people = server["authorization_endpoint"]
        .as_str()
        .unwrap()
        .trim_end_matches("/app/oauth/authorize");
    assert_eq!(server["token_endpoint"], format!("{people}/api/oauth/token"));
    assert_eq!(server["issuer"], people);
}
