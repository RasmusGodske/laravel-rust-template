//! The one door into a session. Every sign-in method proves who someone is, then calls this.

use laravel::prelude::Session;
use laravel::str::Uuid;

use super::{SignInAttemptCreationService, SignInFinishService, SignInLogCreationService};
use crate::modules::identity::modules::authentication::data::{AuthenticationSignInMethodKind, SignInNext, Visitor};

pub struct SignInDoorService;

impl SignInDoorService {
    /// A method proved who someone is with one factor (a password, a link, a provider's account). The person gets a session only
    /// when every sign-in step that applies to them is done: until then they are sent to the step's page.
    pub async fn complete(
        session: &Session,
        user_id: Uuid,
        method: AuthenticationSignInMethodKind,
        visitor: &Visitor,
    ) -> laravel::Result<SignInNext> {
        Self::begin(session, user_id, method, 1, visitor).await
    }

    /// A method that proved two factors at once: a passkey the person unlocked with their face, finger or device code is
    /// something they have and something they are or know.
    pub async fn complete_with_two_factors(
        session: &Session,
        user_id: Uuid,
        method: AuthenticationSignInMethodKind,
        visitor: &Visitor,
    ) -> laravel::Result<SignInNext> {
        Self::begin(session, user_id, method, 2, visitor).await
    }

    async fn begin(
        session: &Session,
        user_id: Uuid,
        method: AuthenticationSignInMethodKind,
        factors_proven: i32,
        visitor: &Visitor,
    ) -> laravel::Result<SignInNext> {
        let attempt = SignInAttemptCreationService::start(user_id, method.as_str(), factors_proven, visitor).await?;
        SignInFinishService::advance(session, attempt, visitor, method.as_str()).await
    }

    /// Writes a failed attempt to the log. `user_id` is known only when the method found a user.
    pub async fn record_failure(
        method: AuthenticationSignInMethodKind,
        user_id: Option<Uuid>,
        visitor: &Visitor,
    ) -> laravel::Result<()> {
        SignInLogCreationService::record(
            user_id,
            method.as_str(),
            "failed",
            visitor.ip.clone(),
            visitor.user_agent.clone(),
        )
        .await
    }
}
