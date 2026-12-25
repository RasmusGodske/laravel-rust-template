//! The providers: the deployment's (from the environment, never in the database) and the rows an admin adds, merged by key, with their pages.

use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

const PAGE: &str = "/app/settings/sign-in/oidc";

fn secret_file(content: &str) -> String {
    let path = std::env::temp_dir().join(format!("app-secret-{}", laravel::str::uuid()));
    std::fs::write(&path, content).unwrap();
    path.to_string_lossy().into_owned()
}

fn app_with_one_provider_from_the_environment() -> Application {
    // The secret of `staff` is in a mounted file, as Kubernetes mounts one.
    let file = secret_file("a-secret-from-a-file\n");
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", "https://login.example.com/"),
            ("OIDC_STAFF_CLIENT_ID", "app"),
            ("OIDC_STAFF_CLIENT_SECRET_FILE", file.as_str()),
            ("OIDC_STAFF_ADMIN_GROUP", "admins"),
            ("OIDC_GO_STRAIGHT", "true"),
        ])
        .create()
}

fn added(key: &str, label: &str) -> Vec<(String, String)> {
    [
        ("key", key),
        ("label", label),
        ("issuer", "https://partners.example.com/"),
        ("client_id", "app-partners"),
        ("client_secret", "a-partner-secret-value-kept-safe"),
        ("groups_claim", "roles"),
        ("admin_group", "partner-admins"),
    ]
    .into_iter()
    .map(|(name, value)| (name.to_owned(), value.to_owned()))
    .collect()
}

#[laravel::test(app = app_with_one_provider_from_the_environment)]
async fn the_list_has_the_deployments_provider_greyed_beside_the_added_ones_and_none_of_it_shows_a_secret(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;

    // An admin adds one with a key of its own, and one with the deployment's key, which is refused: people's links hang on a key, so it is not taken twice.
    app.post(PAGE)
        .with_cookies_from(&admin)
        .form(added("partners", "Partners"))
        .await
        .assert_redirect_to(format!("{PAGE}/partners"));
    app.post(PAGE)
        .with_cookies_from(&admin)
        .form(added("staff", "Staff (old)"))
        .await
        .assert_redirect();

    let page = app.get(PAGE).with_cookies_from(&admin).await;
    page.assert_inertia()
        .component("identity/authentication/sign_in_method/oidc/Index")
        .has_count("providers", 2)
        .equals("providers.0.key", "staff")
        .equals("providers.0.source", "deployment")
        .equals("providers.0.overridden", false)
        .equals("providers.0.issuer", "https://login.example.com")
        .equals("providers.0.secret_is_set", true)
        .equals("providers.1.key", "partners")
        .equals("providers.1.source", "saved")
        .equals("providers.1.overridden", false)
        .equals("go_straight.source", "deployment");
    let body = page.text();
    for secret in ["a-secret-from-a-file", "a-partner-secret-value-kept-safe"] {
        assert!(!body.contains(secret), "{secret} reached a page");
    }
    // The deployment's provider is not a row; the added ones are, and their secret is encrypted.
    let keys: Vec<String> = laravel::db::table("oidc_providers").pluck("key").await?;
    assert_eq!(keys, ["partners"]);
    let kept: Vec<String> = laravel::db::table("oidc_providers")
        .pluck("client_secret_encrypted")
        .await?;
    assert!(
        kept.iter()
            .all(|secret| !secret.contains("a-partner-secret-value-kept-safe")),
        "a secret is kept in the clear"
    );
    Ok(())
}

#[laravel::test(app = app_with_one_provider_from_the_environment)]
async fn the_deployments_provider_cannot_be_changed_or_removed_and_an_added_one_can_be_changed_and_removed(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    app.post(PAGE)
        .with_cookies_from(&admin)
        .form(added("partners", "Partners"))
        .await
        .assert_redirect();

    // The deployment's: its page says so, and nothing changes it.
    app.get(format!("{PAGE}/staff"))
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/oidc/Show")
        .equals("provider.source", "deployment");
    app.put(format!("{PAGE}/staff"))
        .with_cookies_from(&admin)
        .form(added("staff", "Hijacked"))
        .await
        .assert_forbidden();
    app.request(laravel::http::Method::DELETE, format!("{PAGE}/staff"))
        .with_cookies_from(&admin)
        .await
        .assert_forbidden();

    // An added one: its key is never changed, a secret left empty is left as it is, and removing it takes the row away.
    let mut changed = added("renamed", "Partners (changed)");
    changed.retain(|(name, _)| name != "client_secret");
    app.put(format!("{PAGE}/partners"))
        .with_cookies_from(&admin)
        .form(changed)
        .await
        .assert_redirect_to(format!("{PAGE}/partners"));
    let row = laravel::db::table("oidc_providers");
    assert_eq!(row.pluck::<String>("key").await?, ["partners"]);
    assert_eq!(
        laravel::db::table("oidc_providers").pluck::<String>("label").await?,
        ["Partners (changed)"]
    );
    app.request(laravel::http::Method::DELETE, format!("{PAGE}/partners"))
        .with_cookies_from(&admin)
        .await
        .assert_redirect_to(PAGE);
    assert_eq!(laravel::db::table("oidc_providers").count().await?, 0);
    app.get(format!("{PAGE}/partners"))
        .with_cookies_from(&admin)
        .await
        .assert_not_found();
    // Adding and changing are in the activity, by key and never by secret.
    let entries: Vec<String> = laravel::db::table("activity_entries").pluck("event_key").await?;
    for key in [
        "oidc.provider_created",
        "oidc.provider_changed",
        "oidc.provider_removed",
    ] {
        assert!(
            entries.iter().any(|entry| entry == key),
            "{key} is not in the activity: {entries:?}"
        );
    }
    Ok(())
}

#[laravel::test(app = app_with_one_provider_from_the_environment)]
async fn each_rule_about_a_provider_has_a_value_that_breaks_it_and_a_normal_user_is_refused(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    user_with_password("ada@example.com", false).await;
    let admin = sign_in(&app, "root@example.com").await;
    let normal = sign_in(&app, "ada@example.com").await;

    let with = |field: &str, value: &str| {
        let mut form = added("partners", "Partners");
        form.retain(|(name, _)| name != field);
        form.push((field.to_owned(), value.to_owned()));
        form
    };
    for (field, bad) in [
        ("key", "Has Capitals"),
        ("key", "1starts_with_a_digit"),
        ("key", "staff"), // taken by the deployment's
        ("issuer", "not a web address"),
        ("issuer", "ftp://login.example.com"),
        ("client_secret", ""),
    ] {
        app.post(PAGE)
            .with_cookies_from(&admin)
            .form(with(field, bad))
            .await
            .assert_redirect();
        assert_eq!(
            laravel::db::table("oidc_providers").count().await?,
            0,
            "{field} = {bad:?} was accepted"
        );
    }

    app.get(PAGE).with_cookies_from(&normal).await.assert_forbidden();
    app.get(format!("{PAGE}/staff"))
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.post(PAGE)
        .with_cookies_from(&normal)
        .form(added("partners", "Partners"))
        .await
        .assert_forbidden();
    app.get(format!("{PAGE}/create"))
        .with_cookies_from(&normal)
        .await
        .assert_inertia()
        .equals("create_check.refusal.reason_key", "oidc.not_admin");
    assert_eq!(laravel::db::table("oidc_providers").count().await?, 0);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_saves_whether_the_sign_in_page_goes_straight_and_a_bad_value_saves_nothing(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    app.put(PAGE)
        .with_cookies_from(&admin)
        .form([("go_straight", "true")])
        .await
        .assert_redirect_to(PAGE);
    app.get(PAGE)
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("go_straight.source", "saved")
        .equals("go_straight.value", "true");
    app.put(PAGE)
        .with_cookies_from(&admin)
        .form([("go_straight", "maybe")])
        .await;
    app.get(PAGE)
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("go_straight.value", "true");
    Ok(())
}

fn app_with_a_provider_the_deployment_switched_off() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("OIDC_PROVIDERS", "staff"),
            ("OIDC_STAFF_ISSUER", "https://login.example.com"),
            ("OIDC_STAFF_CLIENT_ID", "app"),
            ("OIDC_STAFF_CLIENT_SECRET", "a-secret-from-the-environment"),
            ("OIDC_STAFF_ACTIVE", "false"),
        ])
        .create()
}

#[laravel::test(app = app_with_a_provider_the_deployment_switched_off)]
async fn a_provider_the_deployment_switches_off_is_listed_as_not_active_and_has_no_button(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;

    app.get(PAGE)
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .has_count("providers", 1)
        .equals("providers.0.active", false)
        .equals("providers.0.in_use", false);
    // Not active: no button, and OpenID Connect is off.
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .has_count("method_buttons", 0);
    app.get("/app/settings/sign-in")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .equals("methods.3.on", false);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn only_an_admin_sees_the_activity_about_a_provider_and_about_a_setting(app: Application) -> laravel::Result<()> {
    use app::modules::activity::{ActivityQueryOnBehalfService, SubjectRef};
    use app::modules::identity::modules::actor::Actor;

    let root = user_with_password("root@example.com", true).await;
    let ada = user_with_password("ada@example.com", false).await;
    let admin = sign_in(&app, "root@example.com").await;
    app.post(PAGE)
        .with_cookies_from(&admin)
        .form(added("partners", "Partners"))
        .await
        .assert_redirect();
    app.put("/app/settings/sign-in/oidc")
        .with_cookies_from(&admin)
        .form([("go_straight", "true")])
        .await
        .assert_redirect();

    for subject in [
        SubjectRef::new("oidc_provider", "partners"),
        SubjectRef::new("app_setting", "oidc.go_straight"),
    ] {
        let seen_by_the_admin = ActivityQueryOnBehalfService::new(&Actor::user(root))
            .about(&subject)
            .await?;
        assert!(
            !seen_by_the_admin.is_empty(),
            "the admin sees nothing about {subject:?}"
        );
        let seen_by_a_normal_user = ActivityQueryOnBehalfService::new(&Actor::user(ada))
            .about(&subject)
            .await?;
        assert!(
            seen_by_a_normal_user.is_empty(),
            "a normal user sees entries about {subject:?}"
        );
    }
    Ok(())
}

#[laravel::test(app = app_with_one_provider_from_the_environment)]
async fn a_saved_secret_is_not_sent_to_a_new_issuer_unless_the_secret_is_typed_again(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    app.post(PAGE)
        .with_cookies_from(&admin)
        .form(added("partners", "Partners"))
        .await
        .assert_redirect();
    let issuer = || async { laravel::db::table("oidc_providers").pluck::<String>("issuer").await };

    // Another origin and no secret typed: nothing changes.
    let mut moved = added("partners", "Partners");
    moved.retain(|(name, _)| name != "client_secret" && name != "issuer");
    moved.push(("issuer".to_owned(), "https://evil.example.net/".to_owned()));
    app.put(format!("{PAGE}/partners"))
        .with_cookies_from(&admin)
        .form(moved.clone())
        .await;
    assert_eq!(issuer().await?, ["https://partners.example.com"]);

    // The same origin (another path) with no secret typed is an ordinary change.
    let mut same_origin = moved.clone();
    same_origin.retain(|(name, _)| name != "issuer");
    same_origin.push(("issuer".to_owned(), "https://partners.example.com/realm/two".to_owned()));
    app.put(format!("{PAGE}/partners"))
        .with_cookies_from(&admin)
        .form(same_origin)
        .await;
    assert_eq!(issuer().await?, ["https://partners.example.com/realm/two"]);

    // Another origin with the secret typed again is allowed.
    moved.push(("client_secret".to_owned(), "a-new-secret-for-the-new-issuer".to_owned()));
    app.put(format!("{PAGE}/partners"))
        .with_cookies_from(&admin)
        .form(moved)
        .await;
    assert_eq!(issuer().await?, ["https://evil.example.net"]);
    Ok(())
}

fn app_with_a_valid_and_an_invalid_provider_key_in_the_environment() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([
            ("OIDC_PROVIDERS", "staff,Bad Key,2fast"),
            ("OIDC_STAFF_NAME", "Staff"),
            ("OIDC_STAFF_ISSUER", "https://login.example.com/"),
            ("OIDC_STAFF_CLIENT_ID", "app"),
            ("OIDC_STAFF_CLIENT_SECRET", "a-secret-from-the-environment"),
        ])
        .create()
}

/// A key is lowercase words joined with underscores: one that is not is left out, and the valid ones beside it stay.
#[laravel::test(app = app_with_a_valid_and_an_invalid_provider_key_in_the_environment)]
async fn a_provider_key_that_is_not_a_key_is_left_out_and_the_valid_one_beside_it_stays(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    app.get(PAGE)
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/oidc/Index")
        .has_count("providers", 1)
        .equals("providers.0.key", "staff");
    Ok(())
}

#[laravel::test(app = app_with_one_provider_from_the_environment)]
async fn a_saved_row_with_the_key_the_deployment_now_sets_is_kept_in_the_list_marked_overridden_and_the_deployment_wins(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let admin = sign_in(&app, "root@example.com").await;
    // A row added before the deployment began to set `staff` (it cannot be added now: the key is taken), made here by renaming one the page added.
    app.post(PAGE)
        .with_cookies_from(&admin)
        .form(added("partners", "Staff (old)"))
        .await
        .assert_redirect();
    let connection = laravel::db::default_connection()?;
    laravel::db::query!(
        connection,
        "UPDATE oidc_providers SET key = 'staff' WHERE key = 'partners'"
    )
    .statement()
    .await?;

    app.get(PAGE)
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .has_count("providers", 2)
        .equals("providers.0.key", "staff")
        .equals("providers.0.source", "deployment")
        .equals("providers.0.issuer", "https://login.example.com")
        .equals("providers.1.key", "staff")
        .equals("providers.1.source", "saved")
        .equals("providers.1.overridden", true);
    Ok(())
}
