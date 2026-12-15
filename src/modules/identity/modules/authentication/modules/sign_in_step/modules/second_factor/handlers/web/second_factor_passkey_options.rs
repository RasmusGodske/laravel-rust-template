use laravel::axum::Json;
use laravel::prelude::*;
use serde_json::{Value, json};

use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::SecondFactorPasskeyOptionsInput;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::on_behalf::SecondFactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::SignInAttemptQueryService;

/// The options the browser's passkey ceremony starts from. 404 without a sign-in in the middle.
pub async fn second_factor_passkey_options(
    session: Session,
    Json(input): Json<SecondFactorPasskeyOptionsInput>,
) -> laravel::Result<Json<Value>> {
    let Some(attempt) = SignInAttemptQueryService::current(&session).await? else {
        return Err(laravel::abort(404));
    };
    let options = SecondFactorUpdateOnBehalfService::new(&attempt)
        .passkey_options(&input.purpose)
        .await
        .map_err(laravel::Error::from)?;
    Ok(Json(json!(options)))
}
