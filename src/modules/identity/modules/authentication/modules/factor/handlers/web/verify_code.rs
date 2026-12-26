use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::{
    FactorContext, FactorKind, FactorVerifyInput,
};
use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::FactorVerifyUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};

/// Verifies it is them with a code or a link, for the sensitive things the page asks about. It is recorded against the session.
pub async fn verify_code(
    actor: Actor,
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<FactorVerifyInput>,
) -> laravel::Result<Redirect> {
    let Some(current) = CurrentSessionQueryService::of(&session).await? else {
        return Err(laravel::abort(403));
    };
    let ctx = FactorContext {
        session_id: Some(current.id),
        ip: visitor.ip,
        ..FactorContext::default()
    };
    let proven = match FactorKind::parse(&input.kind) {
        Some(kind) => FactorVerifyUpdateOnBehalfService::new(&actor)
            .verify(kind, &ctx, input.code.as_deref().unwrap_or_default())
            .await
            .map_err(laravel::Error::from)?,
        None => false,
    };
    let key = if proven {
        "identity-authentication-factor-verify-code-verified"
    } else {
        "identity-authentication-factor-verify-code-did-not-work"
    };
    // What worked is a one-time message (a toast); what did not is said where the person did it.
    Ok(Redirect::route(security_factors, ()).with(
        if proven { "status" } else { "problem" },
        TranslationQueryService::text_now(key, &[]),
    ))
}
