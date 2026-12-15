use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::CurrentSession;
use crate::modules::identity::modules::authentication::StepUpAction;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorError;
use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::{FactorQueryOnBehalfService, FactorStepUpQueryOnBehalfService};
use crate::modules::identity::modules::authentication::modules::factor::views::PersonFactorsViewData;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// One person's factors for an admin: it composes the on-behalf services' answers and decides nothing.
pub struct PersonFactorsDataView<'a> {
    actor: &'a Actor,
}

impl<'a> PersonFactorsDataView<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    pub async fn view(&self, session: &CurrentSession, user_id: Uuid) -> Result<PersonFactorsViewData, FactorError> {
        let query = FactorQueryOnBehalfService::new(self.actor);
        Ok(PersonFactorsViewData {
            breadcrumbs: vec![Breadcrumb::current("Two-factor")],
            user_id: user_id.to_string(),
            factors: query.rows_of_user(user_id).await?,
            activity: query.activity_of_user(user_id, 20).await?,
            reset_check: FactorStepUpQueryOnBehalfService::new(self.actor)
                .check(session, StepUpAction::ResetFactors)
                .await?,
        })
    }
}
