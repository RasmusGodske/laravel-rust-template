use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodPlace;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::RegistrationCreationService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::SignInMethodWayQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::views::SignInMethodSignInViewData;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::{
    SignInSettingQueryService, SignInSettings,
};
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-in page: the ways that are switched on and work, each as the method gave it, and nothing that names a method.
pub struct SignInMethodSignInDataView;

impl SignInMethodSignInDataView {
    pub async fn view() -> laravel::Result<SignInMethodSignInViewData> {
        let settings = SignInSettingQueryService::current().await?;
        let ways = SignInMethodWayQueryService::of(SignInMethodPlace::SignIn).await?;
        let nothing_works_message = if ways.is_empty() {
            Some(Self::say_nothing_works(&settings))
        } else {
            None
        };
        Ok(SignInMethodSignInViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-in-sign-in",
                &[],
            ))],
            ways,
            nothing_works_message,
            sign_up_check: RegistrationCreationService::can_sign_up().await?,
        })
    }

    /// The plain message a guest reads, which names no variable and no mailer, and a line in the log that does: nobody can sign in, and the person who runs the
    /// deployment must hear of it. The reasons are the settings page's to show an admin.
    fn say_nothing_works(settings: &SignInSettings) -> String {
        let reasons: Vec<&str> = settings.not_working.iter().map(|(_, reason)| reason.as_str()).collect();
        crate::log_event!(
            error,
            "sign_in_method.no_way_to_sign_in",
            variable = SignInSettings::METHODS_VARIABLE,
            reasons = %reasons.join(" "),
            "no way to sign in is on and works: the sign-in page says so; the methods are set by the variable and the Sign-in page of Settings"
        );
        TranslationQueryService::text_now("identity-authentication-sign-in-method-sign-in-nothing-works", &[])
    }

    /// Where the page sends the person at once, when a method says it should: the first that does.
    pub async fn goes_straight_to() -> laravel::Result<Option<String>> {
        for registration in SignInRegistryQueryService::all() {
            if let Some(go_straight) = registration.go_straight
                && let Some(address) = go_straight().await?
            {
                return Ok(Some(address));
            }
        }
        Ok(None)
    }
}
