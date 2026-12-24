use crate::modules::identity::modules::user::role_handlers::web::index;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The step "Users" of a trail, linking to the list of the people: the word and the address are the user module's, so a page of another module that
/// hangs under Users (a person's two-factor page) asks here and says neither.
pub struct UserBreadcrumbQueryService;

impl UserBreadcrumbQueryService {
    #[must_use]
    pub fn crumb() -> Breadcrumb {
        Breadcrumb::link(
            &TranslationQueryService::text_now("identity-user-users-users", &[]),
            &RoutePathQueryService::of(index, ()).unwrap_or_else(|_| "/app/settings/users".to_owned()),
        )
    }
}
