use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::services::UserBreadcrumbQueryService;
use crate::modules::identity::modules::user::services::on_behalf::UserCreationOnBehalfService;
use crate::modules::identity::modules::user::views::UserInviteViewData;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page that invites a user: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct UserInviteDataView<'a> {
    actor: &'a Actor,
}

impl<'a> UserInviteDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> UserInviteViewData {
        UserInviteViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                UserBreadcrumbQueryService::crumb(),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "identity-user-users-invite-a-user",
                    &[],
                )),
            ],
            invite_check: UserCreationOnBehalfService::new(self.actor).invite_any_check().await,
        }
    }
}
