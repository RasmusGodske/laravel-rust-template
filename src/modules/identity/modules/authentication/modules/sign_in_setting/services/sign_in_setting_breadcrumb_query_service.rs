use crate::modules::identity::modules::authentication::modules::sign_in_setting::role_handlers::web::show;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The step "Sign-in" of a trail, linking to the overview: the word and the address are this module's, so the page of a method that hangs under it asks here
/// and says neither.
pub struct SignInSettingBreadcrumbQueryService;

impl SignInSettingBreadcrumbQueryService {
    #[must_use]
    pub fn crumb() -> Breadcrumb {
        Breadcrumb::link(
            &TranslationQueryService::text_now("identity-authentication-sign-in-setting-show-title", &[]),
            &RoutePathQueryService::of(show, ()).unwrap_or_else(|_| "/app/settings/sign-in".to_owned()),
        )
    }
}
