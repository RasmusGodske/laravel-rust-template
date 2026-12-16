use crate::modules::support::modules::runtime::modules::translation::{TranslationArg, TranslationQueryService};
use laravel::model::create;
use laravel::str::Uuid;
use laravel::time::{Timestamp, ToSpan};

use super::EmailCodeChallengeQueryService;
use crate::modules::identity::modules::authentication::AuthenticationConfig;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodePurpose;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::models::EmailCodeChallenge;
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;

/// The one place a code is made and sent.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) struct EmailCodeChallengeCreationService;

impl EmailCodeChallengeCreationService {
    /// Makes a six-digit code for the user, keeps only its hash and mails it. A disabled or unknown user gets nothing.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) async fn send(
        user_id: Uuid,
        purpose: EmailCodePurpose,
    ) -> laravel::Result<()> {
        let Some(identity) = UserIdentityService::find(user_id).await? else {
            return Ok(());
        };
        if identity.disabled {
            return Ok(());
        }
        let code = Self::new_code();
        let minutes = laravel::config().section::<AuthenticationConfig>().link_minutes;
        let expires_at: Timestamp = (laravel::now() + minutes.minutes()).into();
        let code_hash = EmailCodeChallengeQueryService::hash(user_id, &code);
        let purpose = purpose.as_str();
        create!(EmailCodeChallenge {
            user_id,
            purpose,
            code_hash,
            wrong_tries: 0,
            expires_at,
        })
        .await?;
        OutboundMailService::send(
            &identity.email,
            &TranslationQueryService::text_now("identity-authentication-factor-email-code-mail-subject", &[]),
            &TranslationQueryService::text_now(
                "identity-authentication-factor-email-code-mail-body",
                &[
                    ("code", TranslationArg::from(code.clone())),
                    ("minutes", TranslationArg::from(minutes)),
                ],
            ),
        )
        .await
    }

    fn new_code() -> String {
        let bytes = *laravel::str::uuid().as_bytes();
        let number = u32::from_be_bytes([bytes[0], bytes[1], bytes[2], bytes[3]]) % 1_000_000;
        format!("{number:06}")
    }
}
