use crate::modules::identity::modules::authentication::modules::sign_in_method::data::SignInMethodButtonHook;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::RegistrationCreationService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::views::SignInMethodSignInViewData;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The sign-in page: only the methods that are switched on, and the buttons that the methods with buttons of their own add.
pub struct SignInMethodSignInDataView;

impl SignInMethodSignInDataView {
    pub async fn view() -> laravel::Result<SignInMethodSignInViewData> {
        let settings = SignInSettingQueryService::current().await?;
        let mut method_buttons = Vec::new();
        for hook in inventory::iter::<SignInMethodButtonHook> {
            method_buttons.extend((hook.buttons)().await?);
        }
        Ok(SignInMethodSignInViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-in-sign-in",
                &[],
            ))],
            password: settings.method_enabled("password"),
            magic_link: settings.method_enabled("magic_link"),
            passkey: settings.method_enabled("passkey"),
            method_buttons,
            sign_up_check: RegistrationCreationService::can_sign_up().await?,
        })
    }

    /// Where the page sends the person at once, when a method says it should: the first that does.
    pub async fn goes_straight_to() -> laravel::Result<Option<String>> {
        for hook in inventory::iter::<SignInMethodButtonHook> {
            if let Some(address) = (hook.go_straight)().await? {
                return Ok(Some(address));
            }
        }
        Ok(None)
    }
}
