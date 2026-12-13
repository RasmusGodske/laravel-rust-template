use app::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;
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
