use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::{ActivityCsv, UserError};
use crate::modules::identity::modules::user::services::on_behalf::UserQueryOnBehalfService;

/// What one actor did, as a CSV file for admins: the same entries as the activity page, through the same on-behalf service.
pub struct UserActivityExportDataView<'a> {
    actor: &'a Actor,
}

impl<'a> UserActivityExportDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn csv(&self, id: Uuid) -> Result<String, UserError> {
        let rows = UserQueryOnBehalfService::new(self.actor).activity_done_by(id).await?;
        Ok(ActivityCsv::render(&rows))
    }
}
