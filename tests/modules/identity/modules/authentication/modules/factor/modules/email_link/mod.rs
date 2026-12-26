use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::authentication::modules::factor::modules::email_link::{
    EmailLinkRequestCreationOnBehalfService, EmailLinkSetupCreationOnBehalfService,
    EmailLinkVerifyUpdateOnBehalfService,
};
use app::modules::identity::modules::authentication::modules::factor::{FactorContext, FactorKind, FactorQueryService};
use app::modules::identity::modules::testing::{sign_in, user_with_password};
use app::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;
use laravel::testing::prelude::*;

/// The secret in the newest link mailed to the address.
async fn secret_sent_to(email: &str) -> String {
    let mail = OutboundMailService::sent_to(email)
        .await
        .unwrap()
        .into_iter()
        .next()
        .expect("no mail was sent");
    mail.body
        .split_whitespace()
        .find(|word| word.contains("/confirm/"))
        .and_then(|link| link.rsplit('/').next())
        .expect("the mail has no link")
        .to_owned()
}

fn path_of(secret: &str) -> laravel::Result<String> {
    Ok(format!("/confirm/{secret}"))
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn email_links_are_set_up_with_one_click(app: Application) -> laravel::Result<()> {
    let user_id = user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/security/factors/email-link")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/app/settings/security/factors");
    assert!(
        FactorQueryService::active_of_kind(user_id, FactorKind::EmailLink)
            .await?
            .is_some()
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_link_proves_the_factor_once_and_only_for_its_person(app: Application) -> laravel::Result<()> {
    let _ = &app;
    let ada = user_with_password("ada@example.com", false).await;
    let bob = user_with_password("bob@example.com", false).await;
    for id in [ada, bob] {
        EmailLinkSetupCreationOnBehalfService::new(&Actor::user(id))
            .confirm(None, &FactorContext::default())
            .await
            .unwrap();
    }
    let ctx = FactorContext::default();
    EmailLinkRequestCreationOnBehalfService::new(&Actor::user(ada))
        .send_second_factor_link(&path_of)
        .await
        .unwrap();
    let secret = secret_sent_to("ada@example.com").await;

    // Someone else's browser cannot use it up.
    assert!(
        !EmailLinkVerifyUpdateOnBehalfService::new(&Actor::user(bob))
            .verify(&ctx, &secret)
            .await
            .unwrap()
    );
    let ada_actor = Actor::user(ada);
    let verify = EmailLinkVerifyUpdateOnBehalfService::new(&ada_actor);
    assert!(verify.verify(&ctx, &secret).await.unwrap());
    assert!(!verify.verify(&ctx, &secret).await.unwrap(), "a link works once");
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn without_the_factor_a_link_proves_nothing(app: Application) -> laravel::Result<()> {
    let _ = &app;
    let ada = user_with_password("ada@example.com", false).await;
    EmailLinkRequestCreationOnBehalfService::new(&Actor::user(ada))
        .send_second_factor_link(&path_of)
        .await
        .unwrap();
    let secret = secret_sent_to("ada@example.com").await;
    assert!(
        !EmailLinkVerifyUpdateOnBehalfService::new(&Actor::user(ada))
            .verify(&FactorContext::default(), &secret)
            .await
            .unwrap()
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_mailed_verification_link_opens_the_page_of_ways_to_sign_in_and_asking_for_it_leads_back_there(
    app: Application,
) -> laravel::Result<()> {
    user_with_password("ada@example.com", false).await;
    let response = sign_in(&app, "ada@example.com").await;
    app.post("/app/settings/security/factors/email-link")
        .with_cookies_from(&response)
        .await
        .assert_redirect_to("/app/settings/security/factors");

    // Asking for a link to verify mails one that opens the page of ways to sign in (where the link is confirmed), and leads back to it.
    app.post("/app/settings/security/verify/challenge")
        .with_cookies_from(&response)
        .form([("kind", "email_link")])
        .await
        .assert_redirect_to("/app/settings/security/factors");
    let mail = OutboundMailService::sent_to("ada@example.com")
        .await
        .unwrap()
        .into_iter()
        .next()
        .expect("no mail was sent");
    assert!(
        mail.body.contains("/app/settings/security/factors?link="),
        "the mailed link does not open the page of ways to sign in: {}",
        mail.body
    );

    Ok(())
}
