use super::PasswordVerifyQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::role_handlers::web::reset_page;
use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenCreationService};
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;
use crate::modules::support::modules::runtime::modules::translation::{TranslationArg, TranslationQueryService};
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Sending a reset link.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) struct PasswordResetCreationService;

impl PasswordResetCreationService {
    /// Sends a reset link if the email belongs to a user who can sign in. The caller gives the same answer either way.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password) async fn request(
        email: &str,
        link_base: &str,
    ) -> laravel::Result<()> {
        if !PasswordVerifyQueryService::can_sign_in().await?.is_allowed() {
            return Ok(());
        }
        let Some(identity) = UserIdentityService::find_by_email(email).await? else {
            return Ok(());
        };
        if identity.disabled {
            return Ok(());
        }
        let secret = LinkTokenCreationService::issue(identity.id, LinkPurpose::PasswordReset).await?;
        let path = RoutePathQueryService::of(reset_page, secret.as_str())?;
        OutboundMailService::send(
            &email.trim().to_lowercase(),
            &TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-password-reset-mail-subject",
                &[],
            ),
            &TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-password-reset-mail-body",
                &[("link", TranslationArg::from(format!("{link_base}{path}")))],
            ),
        )
        .await
    }
}
