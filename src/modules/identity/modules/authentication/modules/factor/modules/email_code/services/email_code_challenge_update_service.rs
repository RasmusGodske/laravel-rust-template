use laravel::model::update;
use laravel::str::Uuid;

use super::EmailCodeChallengeQueryService;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodePurpose;

/// How many wrong tries burn a code.
const MAX_WRONG_TRIES: i32 = 5;

/// Every change to a challenge: a wrong try, the code used.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) struct EmailCodeChallengeUpdateService;

impl EmailCodeChallengeUpdateService {
    /// Checks a typed code against the newest live one. A right code is used up; a wrong one counts, and the fifth burns the code.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) async fn consume(
        user_id: Uuid,
        purpose: EmailCodePurpose,
        code: &str,
    ) -> laravel::Result<bool> {
        let Some(mut challenge) = EmailCodeChallengeQueryService::live(user_id, purpose).await? else {
            return Ok(false);
        };
        if challenge.wrong_tries >= MAX_WRONG_TRIES {
            return Ok(false);
        }
        if challenge.code_hash == EmailCodeChallengeQueryService::hash(user_id, code.trim()) {
            update!(challenge {
                used_at: Some(laravel::now().into()) as Option<laravel::time::Timestamp>
            })
            .await?;
            return Ok(true);
        }
        let wrong_tries = challenge.wrong_tries + 1;
        update!(challenge { wrong_tries }).await?;
        Ok(false)
    }
}
