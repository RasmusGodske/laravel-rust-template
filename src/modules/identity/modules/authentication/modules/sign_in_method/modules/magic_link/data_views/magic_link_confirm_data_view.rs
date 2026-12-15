use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::services::MagicLinkUsabilityQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::views::MagicLinkConfirmViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page that asks to confirm before a link is used.
pub struct MagicLinkConfirmDataView;

impl MagicLinkConfirmDataView {
    pub async fn view(token: String) -> laravel::Result<MagicLinkConfirmViewData> {
        Ok(MagicLinkConfirmViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-magic-link-magic-link-confirm-data-view-sign-in",
                &[],
            ))],
            usable: MagicLinkUsabilityQueryService::link_is_usable(&token).await?,
            token,
        })
    }
}
