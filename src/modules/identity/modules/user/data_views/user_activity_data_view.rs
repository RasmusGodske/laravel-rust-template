use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserError;
use crate::modules::identity::modules::user::services::UserBreadcrumbQueryService;
use crate::modules::identity::modules::user::services::on_behalf::UserQueryOnBehalfService;
use crate::modules::identity::modules::user::views::UserActivityViewData;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// What one actor did, for admins: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct UserActivityDataView<'a> {
    actor: &'a Actor,
}

impl<'a> UserActivityDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self, id: Uuid) -> Result<UserActivityViewData, UserError> {
        Ok(UserActivityViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                UserBreadcrumbQueryService::crumb(),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "identity-user-user-activity-data-view-activity",
                    &[],
                )),
            ],
            actor_id: id.to_string(),
            rows: UserQueryOnBehalfService::new(self.actor).activity_done_by(id).await?,
        })
    }
}
