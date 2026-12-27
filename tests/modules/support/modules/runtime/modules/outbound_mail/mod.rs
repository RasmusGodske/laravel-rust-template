use app::modules::support::modules::runtime::modules::outbound_mail::{MailDelivery, OutboundMailService};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_fake_keeps_what_was_sent_and_forgets_it_on_request(_app: Application) -> laravel::Result<()> {
    OutboundMailService::send("ada@example.com", "Hello", "Body one").await?;
    OutboundMailService::send("bob@example.com", "Other", "Body two").await?;

    let kept = OutboundMailService::sent_to("ada@example.com").await?;
    assert_eq!(kept.len(), 1);
    assert_eq!(kept[0].subject, "Hello");

    OutboundMailService::forget("ada@example.com").await?;
    assert!(OutboundMailService::sent_to("ada@example.com").await?.is_empty());
    assert_eq!(OutboundMailService::all_sent().await?.len(), 1);
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_local_inbox_page_shows_the_mail_escaped(app: Application) -> laravel::Result<()> {
    OutboundMailService::send("ada@example.com", "Hi <b>", "A & B").await?;
    let page = app.get("/dev/inbox").await;
    page.assert_ok();
    assert!(page.text().contains("Hi &lt;b&gt;"), "{}", page.text());
    assert!(page.text().contains("A &amp; B"));
    Ok(())
}

fn app_with_mail(envs: &[(&str, &str)]) -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs(envs.iter().copied())
        .create()
}

fn app_with_the_fake_where_the_app_is_developed() -> Application {
    app_with_mail(&[])
}

fn app_with_a_mailer_that_only_writes_a_log() -> Application {
    app_with_mail(&[("MAIL_DRIVER", "real"), ("MAIL_MAILER", "log")])
}

fn app_with_a_failover_mailer() -> Application {
    // `failover` tries `resend`, then `ses`: it sends.
    app_with_mail(&[("MAIL_DRIVER", "real"), ("MAIL_MAILER", "failover")])
}

#[laravel::test(app = app_with_the_fake_where_the_app_is_developed)]
async fn the_fake_counts_as_arriving_only_where_the_app_is_developed(_app: Application) {
    assert_eq!(OutboundMailService::delivery(), MailDelivery::KeptInDevelopmentInbox);
    assert!(OutboundMailService::delivery().arrives());
}

#[laravel::test(app = app_with_a_mailer_that_only_writes_a_log)]
async fn a_mailer_that_only_writes_a_log_sends_to_nobody_and_says_which_variable(_app: Application) {
    assert_eq!(
        OutboundMailService::delivery(),
        MailDelivery::NotSent {
            because: "MAIL_MAILER is log".to_owned()
        }
    );
}

#[laravel::test(app = app_with_a_failover_mailer)]
async fn a_failover_mailer_sends_when_a_mailer_it_names_does(_app: Application) {
    assert_eq!(OutboundMailService::delivery(), MailDelivery::Sent);
}

#[test]
fn the_development_inbox_reaches_nobody_in_production_and_a_failover_sends_when_any_mailer_it_names_does() {
    assert!(!MailDelivery::of_setup(true, true, "log", None).arrives());
    assert!(MailDelivery::of_setup(true, false, "log", None).arrives());
    assert_eq!(MailDelivery::of_setup(false, true, "resend", None), MailDelivery::Sent);
    let only_logs = ["log".to_owned()];
    let sends_second = ["log".to_owned(), "ses".to_owned()];
    assert!(!MailDelivery::of_setup(false, true, "failover", Some(&only_logs)).arrives());
    assert_eq!(
        MailDelivery::of_setup(false, true, "failover", Some(&sends_second)),
        MailDelivery::Sent
    );
}
