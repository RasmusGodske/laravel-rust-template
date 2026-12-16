use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::PasswordResetQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::views::PasswordResetViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page that sets a new password from a link.
pub struct PasswordResetDataView;

impl PasswordResetDataView {
    pub async fn view(token: String) -> laravel::Result<PasswordResetViewData> {
        Ok(PasswordResetViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-password-password-reset-data-view-choose-a-new-password",
                &[],
            ))],
            usable: PasswordResetQueryService::link_is_usable(&token).await?,
            token,
        })
    }
}
