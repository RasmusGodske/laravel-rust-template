use super::{MagicLinkConsumeUpdateService, MagicLinkSignInQueryService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::EmailLinkRequestCreationOnBehalfService;
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::role_handlers::web::confirm_page;

/// Asking for a sign-in link.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkRequestCreationService;

impl MagicLinkRequestCreationService {
    /// Sends a link if the email belongs to a user who can use one. The caller answers the same either way.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn request(
        email: &str,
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
        // The link itself (made once, mailed, used once) is the email link factor's; this method only says who may use it.
        EmailLinkRequestCreationOnBehalfService::new(&Actor::anonymous())
            .send_sign_in_link(identity.id, &|secret| {
                RoutePathQueryService::of(confirm_page, secret)
            })
            .await
    }
}
