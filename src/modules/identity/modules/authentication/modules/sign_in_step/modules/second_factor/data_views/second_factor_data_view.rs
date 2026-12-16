use crate::modules::identity::modules::authentication::SignInAttemptInfo;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::SecondFactorQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::views::SecondFactorViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The step's page: it composes what the person can do and decides nothing.
pub struct SecondFactorDataView;

impl SecondFactorDataView {
    pub async fn view(
        attempt: &SignInAttemptInfo,
        link_token: Option<String>,
    ) -> laravel::Result<SecondFactorViewData> {
        let options = SecondFactorQueryService::options(attempt).await?;
        Ok(SecondFactorViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-step-second-factor-second-factor-data-view-verify-it-s-you",
                &[],
            ))],
            factors: options.usable,
            setup_kinds: options.setup_kinds,
            link_token,
        })
    }
}
