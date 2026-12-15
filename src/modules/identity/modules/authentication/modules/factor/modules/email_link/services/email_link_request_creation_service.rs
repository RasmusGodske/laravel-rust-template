use crate::modules::support::modules::runtime::modules::translation::{TranslationArg, TranslationQueryService};
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenCreationService};
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;

/// The one place a link is made and mailed.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_link) struct EmailLinkRequestCreationService;

impl EmailLinkRequestCreationService {
    /// Makes a single-use link for the user and mails it to their address. `path_of` turns the link's secret into the path of the
    /// page that confirms it. A disabled user gets nothing.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_link) async fn send(
        user_id: Uuid,
        purpose: LinkPurpose,
        subject_key: &str,
        intro_key: &str,
        path_of: &(dyn Fn(&str) -> laravel::Result<String> + Sync),
    ) -> laravel::Result<()> {
        let Some(identity) = UserIdentityService::find(user_id).await? else {
            return Ok(());
        };
        if identity.disabled {
            return Ok(());
        }
        let secret = LinkTokenCreationService::issue(user_id, purpose).await?;
        let path = path_of(&secret)?;
        let base = laravel::config().app.url.trim_end_matches('/').to_owned();
        OutboundMailService::send(
            &identity.email,
            &TranslationQueryService::text_now(subject_key, &[]),
            &TranslationQueryService::text_now(
                "identity-authentication-factor-email-link-mail-body",
                &[
                    (
                        "intro",
                        TranslationArg::from(TranslationQueryService::text_now(intro_key, &[])),
                    ),
                    ("link", TranslationArg::from(format!("{base}{path}"))),
                ],
            ),
        )
        .await
    }
}
