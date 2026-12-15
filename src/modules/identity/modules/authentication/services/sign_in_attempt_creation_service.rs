use laravel::model::create;
use laravel::str::Uuid;
use laravel::time::{Timestamp, ToSpan};

use crate::modules::identity::modules::authentication::data::Visitor;
use crate::modules::identity::modules::authentication::models::SignInAttempt;

/// How long a person has to do the steps after a method proved who they are.
const ATTEMPT_MINUTES: i64 = 15;

/// The one place an attempt is made.
pub(in crate::modules::identity::modules::authentication) struct SignInAttemptCreationService;

impl SignInAttemptCreationService {
    pub(in crate::modules::identity::modules::authentication) async fn start(
        user_id: Uuid,
        method: &str,
        factors_proven: i32,
        visitor: &Visitor,
    ) -> laravel::Result<SignInAttempt> {
        let expires_at: Timestamp = (laravel::now() + ATTEMPT_MINUTES.minutes()).into();
        let ip_address = visitor.ip.clone();
        let user_agent = visitor.user_agent.clone();
        create!(SignInAttempt {
            user_id,
            method,
            factors_proven,
            completed_steps: "",
            ip_address,
            user_agent,
            expires_at,
        })
        .await
    }
}
