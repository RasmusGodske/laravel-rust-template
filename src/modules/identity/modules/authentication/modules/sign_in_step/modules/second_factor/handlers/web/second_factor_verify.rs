use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use super::second_factor_page;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::{SecondFactorInput, SecondFactorOutcome};
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::on_behalf::SecondFactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::{SignInAttemptQueryService, Visitor};
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

const REFUSED: &str = "identity-authentication-sign-in-step-second-factor-second-factor-verify-that-did-not-work-try";

/// Proves a factor: a code, or the secret of a link. When it holds, the sign-in goes on.
pub async fn second_factor_verify(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<SecondFactorInput>,
) -> laravel::Result<Redirect> {
    let Some(attempt) = SignInAttemptQueryService::current(&session).await? else {
        return Ok(Redirect::route(sign_in_page, ()));
    };
    let outcome = SecondFactorUpdateOnBehalfService::new(&attempt)
        .verify(
            &session,
            &visitor,
            &input.kind,
            input.code.as_deref().unwrap_or_default(),
        )
        .await
        .map_err(laravel::Error::from)?;
    Ok(match outcome {
        SecondFactorOutcome::Passed(next) => match next.destination() {
            Some(to) => Redirect::to(&to),
            None => Redirect::route(sign_in_page, ()),
        },
        _ => Redirect::route(second_factor_page, ()).with("status", TranslationQueryService::text_now(REFUSED, &[])),
    })
}
