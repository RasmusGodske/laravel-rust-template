use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::{
    FactorContext, FactorKind, FactorVerifyInput,
};
use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::FactorVerifyUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Mails the code or link a verification needs, from the Sign-in and security page. The same answer whatever the person has.
pub async fn verify_challenge(
    actor: Actor,
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<FactorVerifyInput>,
) -> laravel::Result<Redirect> {
    let current = CurrentSessionQueryService::of(&session).await?;
    let ctx = FactorContext {
        session_id: current.map(|current| current.id),
        ip: visitor.ip,
        ..FactorContext::default()
    };
    if let Some(kind) = FactorKind::parse(&input.kind) {
        let path_of = |secret: &str| -> laravel::Result<String> {
            Ok(format!(
                "{}?link={secret}",
                RoutePathQueryService::of(security_factors, ())?
            ))
        };
        FactorVerifyUpdateOnBehalfService::new(&actor)
            .challenge(kind, &ctx, &path_of)
            .await
            .map_err(laravel::Error::from)?;
    }
    Ok(Redirect::route(security_factors, ()).with(
        "status",
        TranslationQueryService::text_now(
            "identity-authentication-factor-verify-challenge-if-you-have-set-that",
            &[],
        ),
    ))
}
