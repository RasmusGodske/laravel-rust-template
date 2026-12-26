use app::modules::identity::modules::testing::user_with_password;
use app::modules::support::modules::runtime::modules::translation::{
    TranslationLanguageQueryService, TranslationQueryService,
};
use laravel::testing::prelude::*;

const WRONG_PASSWORD: [(&str, &str); 2] = [("email", "ada@example.com"), ("password", "nope-nope-nope")];

fn following_the_browser() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("APP_LANGUAGE_FROM_BROWSER", "true")])
        .create()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_browser_that_asks_for_danish_is_answered_in_english_unless_the_setting_says_otherwise(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = app
        .post("/auth/sign-in/password")
        .header("accept-language", "da-DK,da;q=0.9")
        .form(WRONG_PASSWORD)
        .await;
    response.assert_invalid_messages(&[("password", "That email and password do not match.")]);
    response.assert_header("content-language", "en");
}

#[laravel::test(app = following_the_browser)]
async fn with_the_setting_on_the_browsers_language_decides_and_the_response_says_which(app: Application) {
    user_with_password("ada@example.com", false).await;
    let danish = app
        .post("/auth/sign-in/password")
        .header("accept-language", "da-DK,da;q=0.9,en;q=0.5")
        .form(WRONG_PASSWORD)
        .await;
    danish.assert_invalid_messages(&[("password", "Mailen og adgangskoden passer ikke sammen.")]);
    danish.assert_header("content-language", "da");

    let english = app.post("/auth/sign-in/password").form(WRONG_PASSWORD).await;
    english.assert_invalid_messages(&[("password", "That email and password do not match.")]);
    english.assert_header("content-language", "en");
}

#[laravel::test(app = following_the_browser)]
async fn a_language_the_app_does_not_have_gets_the_default(app: Application) {
    user_with_password("ada@example.com", false).await;
    let response = app
        .post("/auth/sign-in/password")
        .header("accept-language", "ja,fr;q=0.8")
        .form(WRONG_PASSWORD)
        .await;
    response.assert_invalid_messages(&[("password", "That email and password do not match.")]);
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_key_nobody_has_is_shown_as_itself_and_a_missing_translation_falls_back_to_english(_app: Application) {
    assert_eq!(
        TranslationQueryService::text("da", "no-such-key-anywhere", &[]),
        "no-such-key-anywhere"
    );
    // A regional tag is read as its language.
    assert_eq!(
        TranslationQueryService::text("da-DK", "car-form-save", &[]),
        TranslationQueryService::text("da", "car-form-save", &[])
    );
    // A language with no file at all speaks English.
    assert_eq!(TranslationQueryService::text("xx", "car-form-save", &[]), "Save");
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_persons_own_setting_comes_before_the_browsers(_app: Application) {
    assert_eq!(TranslationLanguageQueryService::choose(Some("da"), Some("en")), "da");
    assert_eq!(TranslationLanguageQueryService::choose(None, Some("da,en;q=0.5")), "da");
    assert_eq!(TranslationLanguageQueryService::choose(Some("xx"), Some("en")), "en");
    assert_eq!(TranslationLanguageQueryService::choose(None, None), "en");
}
