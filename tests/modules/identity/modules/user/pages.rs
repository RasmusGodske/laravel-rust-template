use app::modules::identity::modules::testing::{sign_in, user_with_password};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_normal_user_is_refused_the_admin_pages_and_an_admin_is_not(app: Application) {
    user_with_password("ada@example.com", false).await;
    user_with_password("root@example.com", true).await;
    let normal = sign_in(&app, "ada@example.com").await;
    let admin = sign_in(&app, "root@example.com").await;
    app.get("/adm/users")
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.get("/adm/users").with_cookies_from(&admin).await.assert_ok();
    // The invitation is a page of its own, for an admin only.
    app.get("/adm/users/create")
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.get("/adm/users/create")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/user/UserInvite")
        .has_count("breadcrumbs", 2)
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

    app.get("/adm/users")
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/user/Users");
    app.post("/adm/users")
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
    app.get(format!("/adm/actors/{user_id}/activity"))
        .with_cookies_from(&admin)
        .await
        .assert_inertia()
        .component("identity/user/Activity");
    app.post(format!("/adm/users/{user_id}/disable"))
        .with_cookies_from(&admin)
        .await;
    app.get("/app/cars")
        .with_cookies_from(&normal)
        .await
        .assert_redirect_to("/auth/sign-in");
    app.post(format!("/adm/users/{user_id}/enable"))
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
    app.post("/adm/users")
        .with_cookies_from(&normal)
        .form([("name", "X"), ("email", "x@example.com")])
        .await
        .assert_forbidden();
    app.post(format!("/adm/users/{other}/disable"))
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
    app.post(format!("/adm/users/{other}/erase"))
        .with_cookies_from(&normal)
        .await
        .assert_forbidden();
}
