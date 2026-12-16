use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::axum::Json;
use laravel::prelude::*;

use super::second_factor_page;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::{SecondFactorInput, SecondFactorOutcome};
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::on_behalf::SecondFactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::{SignInAttemptQueryService, Visitor};
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

/// Starts setting up a factor, for a person who has none they can use. An authenticator answers with what to add to the app.
pub async fn second_factor_setup(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<SecondFactorInput>,
) -> laravel::Result<Response> {
    let Some(attempt) = SignInAttemptQueryService::current(&session).await? else {
        return Ok(Redirect::route(sign_in_page, ()).into_response());
    };
    let outcome = SecondFactorUpdateOnBehalfService::new(&attempt)
        .setup(&input.kind, &visitor)
        .await
        .map_err(laravel::Error::from)?;
    Ok(match outcome {
        SecondFactorOutcome::AuthenticatorSetup(shown) => Json(shown).into_response(),
        SecondFactorOutcome::Sent => Redirect::route(second_factor_page, ())
            .with(
                "status",
                TranslationQueryService::text_now(
                    "identity-authentication-sign-in-step-second-factor-second-factor-setup-we-sent-you-a-code",
                    &[],
                ),
            )
            .into_response(),
        _ => Redirect::route(second_factor_page, ())
            .with(
                "status",
                TranslationQueryService::text_now(
                    "identity-authentication-sign-in-step-second-factor-second-factor-setup-that-cannot-be-set-up",
                    &[],
                ),
            )
            .into_response(),
    })
}
