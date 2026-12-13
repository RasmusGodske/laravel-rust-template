use super::{MagicLinkConsumeUpdateService, MagicLinkSignInQueryService};
use crate::modules::identity::modules::authentication::{LinkPurpose, LinkTokenCreationService};
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::role_handlers::web::confirm_page;

/// Sending a sign-in link.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkRequestCreationService;

impl MagicLinkRequestCreationService {
    /// Sends a link if the email belongs to a user who can use one. The caller answers the same either way.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn request(
        email: &str,
        link_base: &str,
    ) -> laravel::Result<()> {
        if !MagicLinkConsumeUpdateService::can_sign_in().is_allowed() {
            return Ok(());
        }
        let Some(identity) = UserIdentityService::find_by_email(email).await? else {
            return Ok(());
        };
        if identity.disabled || !MagicLinkSignInQueryService::is_enrolled(identity.id).await? {
            return Ok(());
        }
        let secret = LinkTokenCreationService::issue(identity.id, LinkPurpose::SignIn).await?;
        let path = RoutePathQueryService::of(confirm_page, secret.as_str())?;
        OutboundMailService::send(
            &email.trim().to_lowercase(),
            "Your sign-in link",
            &format!("Use this link to sign in. It works once and expires soon.\n\n{link_base}{path}\n"),
        )
        .await
    }
}
