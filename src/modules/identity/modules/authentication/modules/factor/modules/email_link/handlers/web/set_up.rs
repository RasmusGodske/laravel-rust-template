use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::FactorContext;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::services::on_behalf::EmailLinkSetupCreationOnBehalfService;
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};

/// Sets email links up as a factor: one click, after verifying recently.
pub async fn set_up(actor: Actor, session: Session, visitor: Visitor) -> laravel::Result<Redirect> {
    let current = CurrentSessionQueryService::of(&session).await?;
    let ctx = FactorContext {
        attempt_id: None,
        session_id: current.as_ref().map(|current| current.id),
        ip: visitor.ip.clone(),
    };
    EmailLinkSetupCreationOnBehalfService::new(&actor)
        .confirm(current.as_ref(), &ctx)
        .await?;
    Ok(Redirect::route(security_factors, ()).with(
        "status",
        TranslationQueryService::text_now(
            "identity-authentication-factor-email-link-set-up-email-links-are-set-up",
            &[],
        ),
    ))
}
