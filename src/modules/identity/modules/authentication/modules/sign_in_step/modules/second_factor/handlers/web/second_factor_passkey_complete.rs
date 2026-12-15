use laravel::axum::Json;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::{SecondFactorOutcome, SecondFactorPasskeyInput};
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::on_behalf::SecondFactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::{SignInAttemptQueryService, Visitor};

/// The browser finished the passkey ceremony. Answers where to go next, or 422.
pub async fn second_factor_passkey_complete(
    session: Session,
    visitor: Visitor,
    Json(input): Json<SecondFactorPasskeyInput>,
) -> laravel::Result<Json<Value>> {
    let Some(attempt) = SignInAttemptQueryService::current(&session).await? else {
        return Err(laravel::abort(404));
    };
    let outcome = SecondFactorUpdateOnBehalfService::new(&attempt)
        .passkey_complete(&session, &visitor, &input)
        .await
        .map_err(laravel::Error::from)?;
    match outcome {
        SecondFactorOutcome::Passed(next) => match next.destination() {
            Some(to) => Ok(Json(json!({ "to": to }))),
            None => Err(laravel::abort(422)),
        },
        _ => Err(laravel::abort(422)),
    }
}
