use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use super::second_factor_page;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::{SecondFactorInput, SecondFactorOutcome};
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::on_behalf::SecondFactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::{SignInAttemptQueryService, Visitor};
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

/// The person typed the first code of the new factor: it is set up, and the sign-in goes on.
pub async fn second_factor_setup_confirm(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<SecondFactorInput>,
) -> laravel::Result<Redirect> {
    let Some(attempt) = SignInAttemptQueryService::current(&session).await? else {
        return Ok(Redirect::route(sign_in_page, ()));
    };
    let outcome = SecondFactorUpdateOnBehalfService::new(&attempt)
        .confirm_setup(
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
        _ => Redirect::route(second_factor_page, ()).with(
            "status",
            TranslationQueryService::text_now(
                "identity-authentication-sign-in-step-second-factor-second-factor-setup-confirm-that-code-did-not-work",
                &[],
            ),
        ),
    })
}
