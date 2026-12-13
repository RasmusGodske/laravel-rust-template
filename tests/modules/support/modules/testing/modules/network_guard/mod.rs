use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_test_that_makes_a_real_outbound_call_fails(_app: Application) {
    let outcome = laravel::http::client::get("https://example.com/").await;
    assert!(outcome.is_err(), "a test reached the real network: {outcome:?}");
}
