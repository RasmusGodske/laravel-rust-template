use laravel::time::ToSpan;

use super::super::FactorQueryService;
use super::super::FactorUseQueryService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorRefusalReason;
use crate::modules::identity::modules::authentication::{CurrentSession, SignInRules, StepUpAction};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The step-up check: a sensitive action asks "did this person prove it is them recently?" and gets an action check, refusing
/// with "Verify it's you first." That sends the person to the verify page.
pub struct FactorStepUpQueryOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> FactorStepUpQueryOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Verified within the project's minutes for this action: by a factor used in this session, or by signing in itself when
    /// that proved two factors (or the person has no factor yet to prove anything with).
    pub async fn check(&self, session: &CurrentSession, action: StepUpAction) -> laravel::Result<ActionCheck> {
        let Some(user_id) = self.actor.user_id() else {
            return Ok(ActionCheck::refused(FactorRefusalReason::PersonOnly));
        };
        let minutes = SignInRules::step_up_minutes(action);
        if FactorUseQueryService::verified_in_session_within(session.id, minutes).await? {
            return Ok(ActionCheck::allowed());
        }
        let fresh_sign_in = session.signed_in_at > (laravel::now() - minutes.minutes()).into();
        if fresh_sign_in
            && (session.factors_proven >= 2 || FactorQueryService::active_of_user(user_id).await?.is_empty())
        {
            return Ok(ActionCheck::allowed());
        }
        Ok(ActionCheck::refused(FactorRefusalReason::VerifyFirst))
    }
}
