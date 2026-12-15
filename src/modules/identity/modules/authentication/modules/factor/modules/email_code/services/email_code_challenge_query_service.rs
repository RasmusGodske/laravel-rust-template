use laravel::str::Uuid;
use sha2::{Digest, Sha256};

use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodePurpose;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::models::EmailCodeChallenge;

/// Every read of challenges. A code is stored only as a hash, bound to the user.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) struct EmailCodeChallengeQueryService;

impl EmailCodeChallengeQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) fn hash(
        user_id: Uuid,
        code: &str,
    ) -> String {
        hex::encode(Sha256::digest(format!("{user_id}:{code}").as_bytes()))
    }

    /// The newest code sent to the user for this purpose that is not used and not expired.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) async fn live(
        user_id: Uuid,
        purpose: EmailCodePurpose,
    ) -> laravel::Result<Option<EmailCodeChallenge>> {
        EmailCodeChallenge::query()
            .filter(
                EmailCodeChallenge::user_id.eq(user_id)
                    & EmailCodeChallenge::purpose.eq(purpose.as_str())
                    & EmailCodeChallenge::used_at.is_null()
                    & EmailCodeChallenge::expires_at.gt(laravel::now()),
            )
            .order_by(EmailCodeChallenge::created_at.desc())
            .first()
            .await
    }
}
