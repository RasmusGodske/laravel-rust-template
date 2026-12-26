use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::CurrentSessionQueryService;
use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::FactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;

/// Removes one of the person's own factors, after they verified recently.
pub async fn retire_factor(actor: Actor, session: Session, Params(id): Params<Uuid>) -> laravel::Result<Redirect> {
    let Some(current) = CurrentSessionQueryService::of(&session).await? else {
        return Err(laravel::abort(403));
    };
    FactorUpdateOnBehalfService::new(&actor)
        .retire_own(&current, id)
        .await?;
    Ok(Redirect::route(security_factors, ()))
}
