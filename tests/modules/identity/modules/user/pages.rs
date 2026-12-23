use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_normal_user_is_refused_the_admin_pages_and_an_admin_is_not(app: Application) {
    user_with_password("ada@example.com", false).await;
    user_with_password("root@example.com", true).await;
    let normal = sign_in(&app, "ada@example.com").await;
    let admin = sign_in(&app, "root@example.com").await;
    app.get("/app/settings/users")
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.get("/app/settings/users")
        .with_cookies_from(&admin)
        .await
        .assert_ok();
    // The invitation is a page of its own: an ordinary person is shown why they cannot invite, and nothing of anyone.
    app.get("/app/settings/users/create")
        .with_cookies_from(&normal)
        .await
        .assert_inertia()
        .component("identity/user/UserInvite")
        .equals("invite_check.refusal.reason_key", "user.not_admin");
    app.get("/app/settings/users/create")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/user/UserInvite")
        .has_count("breadcrumbs", 3)
        .equals("invite_check.refusal", serde_json::Value::Null);
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_person_changes_their_own_profile(app: Application) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let normal = sign_in(&app, "ada@example.com").await;

    app.get("/app/settings/profile")
        .with_cookies_from(&normal)
        .await
        .assert_inertia()
        .component("identity/user/Profile");
    app.put("/app/settings/profile")
        .with_cookies_from(&normal)
        .form([("name", "Ada King")])
        .await;
    assert_eq!(
        laravel::db::table("users")
            .filter(laravel::db::col("id").eq(user_id))
            .pluck::<String>("name")
            .await?,
        vec!["Ada King".to_owned()]
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_admin_invites_looks_at_activity_and_disables_a_user(app: Application) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let user_id = user_with_password("ada@example.com", false).await;
    let admin = sign_in(&app, "root@example.com").await;
    let normal = sign_in(&app, "ada@example.com").await;

    app.get("/app/settings/users")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/user/Users");
    app.post("/app/settings/users")
        .with_cookies_from(&admin)
        .form([("name", "Grace"), ("email", "grace@example.com")])
        .await;
    assert_eq!(
        laravel::db::table("users")
            .filter(laravel::db::col("email").eq("grace@example.com"))
            .count()
            .await?,
        1
    );
    app.get(format!("/app/settings/users/{user_id}/activity"))
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/user/Activity");
    app.post(format!("/app/settings/users/{user_id}/disable"))
        .with_cookies_from(&admin)
        .await;
    app.get("/app/cars")
        .with_cookies_from(&normal)
        .await
        .assert_redirect_to("/auth/sign-in");
    app.post(format!("/app/settings/users/{user_id}/enable"))
        .with_cookies_from(&admin)
        .await;
    assert_eq!(
        laravel::db::table("users")
            .filter(laravel::db::col("id").eq(user_id))
            .filter(laravel::db::col("disabled_at").is_null())
            .count()
            .await?,
        1
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_normal_person_is_refused_every_user_admin_form(app: Application) {
    let other = user_with_password("bob@example.com", false).await;
    user_with_password("ada@example.com", false).await;
    let normal = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/users")
        .with_cookies_from(&normal)
        .form([("name", "X"), ("email", "x@example.com")])
        .await
        .assert_forbidden();
    app.post(format!("/app/settings/users/{other}/disable"))
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.post(format!("/app/settings/users/{other}/erase"))
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
}

/// The old addresses of the administration still work: each leads to where the page is now.
#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_old_administration_addresses_lead_to_the_pages_in_the_app(app: Application) {
    let person = "0192f6a0-0000-7000-8000-000000000001";
    for (old, new) in [
        ("/adm/users".to_owned(), "/app/settings/users".to_owned()),
        ("/adm/users/create".to_owned(), "/app/settings/users/create".to_owned()),
        (
            format!("/adm/users/{person}/factors"),
            format!("/app/settings/users/{person}/factors"),
        ),
        (
            format!("/adm/actors/{person}/activity"),
            format!("/app/settings/users/{person}/activity"),
        ),
        (
            "/adm/service-accounts".to_owned(),
            "/app/settings/service-accounts".to_owned(),
        ),
        (
            "/adm/service-accounts/create".to_owned(),
            "/app/settings/service-accounts/create".to_owned(),
        ),
    ] {
        app.get(&old).await.assert_redirect_to(new);
    }
}

/// With the administration's own middleware gone, each page answers for itself: an ordinary person gets nothing of any of them, and an admin gets all.
#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn an_ordinary_person_is_refused_every_page_of_the_administration(app: Application) {
    user_with_password("ada@example.com", false).await;
    // Somebody else's pages: a person may see their own factors and activity.
    let root = user_with_password("root@example.com", true).await;
    let normal = sign_in(&app, "ada@example.com").await;
    let admin = sign_in(&app, "root@example.com").await;
    for path in [
        "/app/settings/service-accounts".to_owned(),
        format!("/app/settings/users/{root}/factors"),
        format!("/app/settings/users/{root}/activity"),
    ] {
        app.get(&path).with_cookies_from(&normal).await.assert_forbidden();
        app.get(&path).with_cookies_from(&admin).await.assert_ok();
    }
    app.get("/app/settings/service-accounts/create")
        .with_cookies_from(&normal)
        .await
        .assert_inertia()
        .component("identity/service_account/ServiceAccountNew")
        .equals("create_check.refusal.reason_key", "service_account.not_admin");

    // A person's two-factor page hangs under Users, which hangs under Settings: the trail says so, with the addresses found from the handlers.
    app.get(format!("/app/settings/users/{root}/factors"))
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/authentication/factor/PersonFactors")
        .has_count("breadcrumbs", 3)
        .equals("breadcrumbs.0.href", "/app/settings")
        .equals("breadcrumbs.1.href", "/app/settings/users");
}
