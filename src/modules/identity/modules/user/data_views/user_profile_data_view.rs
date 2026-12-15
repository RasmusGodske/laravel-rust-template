use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserError;
use crate::modules::identity::modules::user::services::on_behalf::UserQueryOnBehalfService;
use crate::modules::identity::modules::user::views::UserProfileViewData;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The personal settings page: it composes the on-behalf services' answers and decides nothing about who may see what.
pub struct UserProfileDataView<'a> {
    actor: &'a Actor,
}

impl<'a> UserProfileDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self) -> Result<UserProfileViewData, UserError> {
        let user = UserQueryOnBehalfService::new(self.actor).own_row().await?;
        Ok(UserProfileViewData {
            breadcrumbs: vec![Breadcrumb::current(&TranslationQueryService::text_now(
                "identity-user-user-profile-data-view-personal-settings",
                &[],
            ))],
            name: user.name,
            email: user.email,
        })
    }
}
