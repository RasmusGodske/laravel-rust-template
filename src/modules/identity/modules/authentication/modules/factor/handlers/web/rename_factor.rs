use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::CurrentSessionQueryService;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorRenameInput;
use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::FactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;

pub async fn rename_factor(
    actor: Actor,
    session: Session,
    Params(id): Params<Uuid>,
    Valid(input): Valid<FactorRenameInput>,
) -> laravel::Result<Redirect> {
    let Some(current) = CurrentSessionQueryService::of(&session).await? else {
        return Err(laravel::abort(403));
    };
    FactorUpdateOnBehalfService::new(&actor)
        .rename(&current, id, &input.name)
        .await?;
    Ok(Redirect::route(security_factors, ()))
}
