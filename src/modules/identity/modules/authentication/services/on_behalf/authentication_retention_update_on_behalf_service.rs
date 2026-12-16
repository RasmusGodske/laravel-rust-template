use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::data::AuthenticationError;
use crate::modules::identity::modules::authentication::jobs::RetentionRun;
use crate::modules::identity::modules::authentication::services::AuthenticationAuthorizationService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Running the retention by hand, for an actor: only an administrator may, and the run records who started it. (The scheduled run
/// has no actor and says so.)
pub struct AuthenticationRetentionUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> AuthenticationRetentionUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor run the retention?
    pub async fn run_check(&self) -> ActionCheck {
        AuthenticationAuthorizationService::may_run_any_retention(self.actor).await
    }

    /// Blanks and deletes what is past retention now, in the actor's name.
    pub async fn run(&self) -> Result<RetentionRun, AuthenticationError> {
        if let Some(refusal) = self.run_check().await.refusal {
            return Err(AuthenticationError::Refused(refusal));
        }
        Ok(RetentionRun::now(Some(self.actor)).await?)
    }
}
