use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;
use laravel::str::Uuid;

use super::person_factors_page;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::CurrentSessionQueryService;
use crate::modules::identity::modules::authentication::modules::factor::data::FactorResetInput;
use crate::modules::identity::modules::authentication::modules::factor::services::on_behalf::FactorResetUpdateOnBehalfService;

/// An admin resets one of a person's factors, or all of them. They must have verified recently; the person is told by email.
pub async fn reset_person_factors(
    actor: Actor,
    session: Session,
    Params(user_id): Params<Uuid>,
    Valid(input): Valid<FactorResetInput>,
) -> laravel::Result<Redirect> {
    let Some(current) = CurrentSessionQueryService::of(&session).await? else {
        return Err(laravel::abort(403));
    };
    let ids: Vec<Uuid> = input
        .factor_id
        .as_deref()
        .and_then(|id| id.parse().ok())
        .into_iter()
        .collect();
    FactorResetUpdateOnBehalfService::new(&actor)
        .reset(&current, user_id, &ids)
        .await?;
    Ok(Redirect::route(person_factors_page, user_id).with(
        "status",
        TranslationQueryService::text_now(
            "identity-authentication-factor-reset-person-factors-reset-they-were-told-by",
            &[],
        ),
    ))
}
