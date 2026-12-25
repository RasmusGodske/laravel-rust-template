use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::data::AuthenticatorCodeInput;
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::services::on_behalf::AuthenticatorCodeSetupCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::factor::FactorContext;

/// The person typed the code their app shows. A wrong code is a 422; the right one makes the factor.
pub async fn confirm_setup(
    actor: Actor,
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<AuthenticatorCodeInput>,
) -> laravel::Result<Redirect> {
    let current = CurrentSessionQueryService::of(&session).await?;
    let ctx = FactorContext {
        session_id: current.as_ref().map(|current| current.id),
        ip: visitor.ip.clone(),
        ..FactorContext::default()
    };
    AuthenticatorCodeSetupCreationOnBehalfService::new(&actor)
        .confirm(current.as_ref(), &ctx, &input.code)
        .await?;
    Ok(Redirect::route(security_factors, ()))
}
