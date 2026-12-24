use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserError;
use crate::modules::identity::modules::user::services::on_behalf::{
    UserCreationOnBehalfService, UserQueryOnBehalfService,
};
use crate::modules::identity::modules::user::views::UserIndexViewData;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The admin list of users: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct UserIndexDataView<'a> {
    actor: &'a Actor,
}

impl<'a> UserIndexDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> Result<UserIndexViewData, UserError> {
        Ok(UserIndexViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                Breadcrumb::current(&TranslationQueryService::text_now("identity-user-users-users", &[])),
            ],
            users: UserQueryOnBehalfService::new(self.actor).rows().await?,
            invite_check: UserCreationOnBehalfService::new(self.actor).invite_any_check().await,
        })
    }
}
