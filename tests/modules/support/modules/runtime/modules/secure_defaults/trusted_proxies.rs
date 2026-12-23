use laravel::testing::prelude::*;

fn behind_a_proxy() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("TRUSTED_PROXIES", "*")])
        .create()
}

/// Where a signed-out person is sent from a page of the app, as the `Location` the server answers with.
async fn sign_in_redirect(app: &Application) -> String {
    let response = app
        .get("/app/cars")
        .header("x-forwarded-proto", "https")
        .header("x-forwarded-host", "8000--workspace.example.test")
        .await;
    response.header("location").unwrap_or_default().to_owned()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn forwarded_headers_are_not_believed_when_no_proxy_is_named(app: Application) {
    let location = sign_in_redirect(&app).await;
    assert!(
        !location.contains("workspace.example.test") && !location.starts_with("https://"),
        "a client's own X-Forwarded-* headers were believed: {location}"
    );
}

#[laravel::test(app = behind_a_proxy)]
async fn forwarded_scheme_and_host_are_believed_from_the_named_proxy(app: Application) {
    let location = sign_in_redirect(&app).await;
    assert!(
        location.starts_with("https://8000--workspace.example.test/"),
        "the proxy's scheme and host were not used: {location}"
    );
}
