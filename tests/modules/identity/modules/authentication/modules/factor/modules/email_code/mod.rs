use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::authentication::modules::factor::modules::email_code::{
    EmailCodeSetupCreationOnBehalfService, EmailCodeVerifyUpdateOnBehalfService,
};
use app::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorError, FactorKind, FactorQueryService,
};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use app::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;
use laravel::testing::prelude::*;
use laravel::time::ToSpan;

/// The newest six-digit code mailed to the address.
async fn code_sent_to(email: &str) -> String {
    let mail = OutboundMailService::sent_to(email)
        .await
        .unwrap()
        .into_iter()
        .next()
        .expect("no mail was sent");
    mail.body
        .split_whitespace()
        .find(|word| {
            word.trim_end_matches('.').len() == 6 && word.trim_end_matches('.').chars().all(|c| c.is_ascii_digit())
        })
        .expect("the mail has no code")
        .trim_end_matches('.')
        .to_owned()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn setting_up_email_codes_needs_the_code_that_was_mailed(app: Application) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;

    app.post("/app/settings/security/factors/email-code")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/app/settings/security/factors");
    let code = code_sent_to("ada@example.com").await;

    // A wrong code sets nothing up and is written down as a failure.
    app.post("/app/settings/security/factors/email-code/confirm")
        .with_cookies_from(&response)
        .form([("code", "000000")])
        .await;
    assert!(
        FactorQueryService::active_of_kind(user_id, FactorKind::EmailCode)
            .await?
            .is_none()
    );
    assert_eq!(
        laravel::db::table("factor_uses")
            .filter(laravel::db::col("outcome").eq("failed"))
            .count()
            .await?,
        1
    );

    app.post("/app/settings/security/factors/email-code/confirm")
        .with_cookies_from(&response)
        .form([("code", code.as_str())])
        .await;
    assert!(
        FactorQueryService::active_of_kind(user_id, FactorKind::EmailCode)
            .await?
            .is_some()
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_code_proves_the_factor_once(app: Application) -> laravel::Result<()> {
    let _ = &app;
    let user_id = user_with_password("ada@example.com", false).await;
    let actor = Actor::user(user_id);
    let ctx = FactorContext::default();
    let setup = EmailCodeSetupCreationOnBehalfService::new(&actor);
    setup.begin().await.unwrap();
    setup
        .confirm(None, &ctx, &code_sent_to("ada@example.com").await)
        .await
        .unwrap();

    let verify = EmailCodeVerifyUpdateOnBehalfService::new(&actor);
    verify.challenge(&ctx).await.unwrap();
    let code = code_sent_to("ada@example.com").await;
    assert!(verify.verify(&ctx, &code).await.unwrap());
    assert!(!verify.verify(&ctx, &code).await.unwrap(), "a code works once");
    assert_eq!(
        laravel::db::table("factor_uses")
            .filter(laravel::db::col("outcome").eq("succeeded"))
            .count()
            .await?,
        1
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_code_expires_and_nothing_is_sent_without_the_factor(app: Application) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let actor = Actor::user(user_id);
    let ctx = FactorContext::default();
    let verify = EmailCodeVerifyUpdateOnBehalfService::new(&actor);

    verify.challenge(&ctx).await.unwrap();
    assert!(
        OutboundMailService::sent_to("ada@example.com").await?.is_empty(),
        "no factor, no mail"
    );

    let setup = EmailCodeSetupCreationOnBehalfService::new(&actor);
    setup.begin().await.unwrap();
    setup
        .confirm(None, &ctx, &code_sent_to("ada@example.com").await)
        .await
        .unwrap();
    verify.challenge(&ctx).await.unwrap();
    let code = code_sent_to("ada@example.com").await;
    app.travel(16.minutes());
    assert!(!verify.verify(&ctx, &code).await.unwrap());
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn too_many_wrong_codes_lock_the_person_out(app: Application) -> laravel::Result<()> {
    let _ = &app;
    let user_id = user_with_password("ada@example.com", false).await;
    let actor = Actor::user(user_id);
    let ctx = FactorContext::default();
    let setup = EmailCodeSetupCreationOnBehalfService::new(&actor);
    setup.begin().await.unwrap();
    setup
        .confirm(None, &ctx, &code_sent_to("ada@example.com").await)
        .await
        .unwrap();
    let verify = EmailCodeVerifyUpdateOnBehalfService::new(&actor);
    verify.challenge(&ctx).await.unwrap();
    let right = code_sent_to("ada@example.com").await;

    for _ in 0..5 {
        assert!(!verify.verify(&ctx, "not-it").await.unwrap());
    }
    let locked = verify.verify(&ctx, &right).await;
    assert!(matches!(locked, Err(FactorError::Refused(refusal)) if refusal.reason_key == "factor.too_many_tries"));
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_wrong_code_is_said_as_a_problem_to_show_in_the_dialog_and_not_as_a_message_that_it_worked(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/security/factors/email-code")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/app/settings/security/factors");
    let wrong = app
        .post("/app/settings/security/factors/email-code/confirm")
        .with_cookies_from(&response)
        .form([("code", "000000")])
        .await;
    let page = app
        .get("/app/settings/security/factors")
        .with_cookies_from(&wrong)
        .await;
    let inertia = page.assert_inertia();
    assert!(
        inertia
            .prop("problem")
            .and_then(|value| value.as_str())
            .is_some_and(|text| !text.is_empty())
    );
    assert!(inertia.prop("status").is_none_or(|value| value.is_null()));
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn renaming_and_removing_a_way_to_sign_in_lead_back_to_the_page_of_ways_to_sign_in(
    app: Application,
) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/security/factors/email-code")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/app/settings/security/factors");
    let code = code_sent_to("ada@example.com").await;
    app.post("/app/settings/security/factors/email-code/confirm")
        .with_cookies_from(&response)
        .form([("code", code.as_str())])
        .await
        .assert_redirect_to("/app/settings/security/factors");
    let factor = FactorQueryService::active_of_kind(user_id, FactorKind::EmailCode)
        .await?
        .expect("the email code is on");

    // Changing a way to sign in needs a recent verification: ask for a code and prove it.
    app.post("/app/settings/security/verify/challenge")
        .with_cookies_from(&response)
        .form([("kind", "email_code")])
        .await
        .assert_redirect_to("/app/settings/security/factors");
    let proof = code_sent_to("ada@example.com").await;
    app.post("/app/settings/security/verify")
        .with_cookies_from(&response)
        .form([("kind", "email_code"), ("code", proof.as_str())])
        .await;

    app.put(format!("/app/settings/security/two-step/{factor}"))
        .with_cookies_from(&response)
        .form([("name", "Mail to me")])
        .await
        .assert_redirect_to("/app/settings/security/factors");
    app.delete(format!("/app/settings/security/two-step/{factor}"))
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/app/settings/security/factors");
    assert!(
        FactorQueryService::active_of_kind(user_id, FactorKind::EmailCode)
            .await?
            .is_none()
    );
    Ok(())
}
