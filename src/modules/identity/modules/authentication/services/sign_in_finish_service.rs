use laravel::prelude::Session;

use super::{
    SignInAttemptQueryService, SignInAttemptUpdateService, SignInIntendedService, SignInLogCreationService,
    SignInPipelineService, UserSessionCreationService, UserSessionQueryService,
};
use crate::modules::identity::modules::authentication::data::{SignInNext, Visitor};
use crate::modules::identity::modules::authentication::models::SignInAttempt;
use crate::modules::identity::modules::user::UserIdentityService;

/// Where an attempt goes next: to the page of the next step, or into a session when no step is left.
pub(in crate::modules::identity::modules::authentication) struct SignInFinishService;

impl SignInFinishService {
    pub(in crate::modules::identity::modules::authentication) async fn advance(
        session: &Session,
        attempt: SignInAttempt,
        visitor: &Visitor,
        proven: &str,
    ) -> laravel::Result<SignInNext> {
        let live = UserIdentityService::find(attempt.user_id)
            .await?
            .is_some_and(|identity| !identity.disabled);
        if !live {
            SignInLogCreationService::record(
                Some(attempt.user_id),
                &attempt.method,
                "refused",
                visitor.ip.clone(),
                visitor.user_agent.clone(),
            )
            .await?;
            session.forget(SignInAttemptQueryService::SESSION_KEY);
            return Ok(SignInNext::Refused);
        }
        if let Some(path) = SignInPipelineService::next_path(&attempt).await? {
            session.put(SignInAttemptQueryService::SESSION_KEY, attempt.id);
            return Ok(SignInNext::StepRequired { path });
        }
        // Every step that applies is done: the attempt becomes a session with a new id, so a planted one is useless.
        session.regenerate()?;
        let row = UserSessionCreationService::start(
            attempt.user_id,
            &attempt.method,
            proven,
            attempt.factors_proven,
            visitor.ip.clone(),
            visitor.user_agent.clone(),
        )
        .await?;
        session.put(UserSessionQueryService::SESSION_ROW_KEY, row.id);
        session.forget(SignInAttemptQueryService::SESSION_KEY);
        SignInLogCreationService::record(
            Some(attempt.user_id),
            &attempt.method,
            "succeeded",
            visitor.ip.clone(),
            visitor.user_agent.clone(),
        )
        .await?;
        SignInAttemptUpdateService::finish(attempt).await?;
        Ok(SignInNext::SignedIn {
            destination: SignInIntendedService::take(session),
        })
    }
}
