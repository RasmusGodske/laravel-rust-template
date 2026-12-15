use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use super::second_factor_page;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::SecondFactorInput;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::on_behalf::SecondFactorUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::{SignInAttemptQueryService, Visitor};
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

/// Mails the code or the link. The answer is the same whether or not the person has that factor.
pub async fn second_factor_challenge(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<SecondFactorInput>,
) -> laravel::Result<Redirect> {
    let Some(attempt) = SignInAttemptQueryService::current(&session).await? else {
        return Ok(Redirect::route(sign_in_page, ()));
    };
    let path_of = |secret: &str| -> laravel::Result<String> {
        Ok(format!(
            "{}?link={secret}",
            RoutePathQueryService::of(second_factor_page, ())?
        ))
    };
    SecondFactorUpdateOnBehalfService::new(&attempt)
        .challenge(&input.kind, &visitor, &path_of)
        .await
        .map_err(laravel::Error::from)?;
    Ok(Redirect::route(second_factor_page, ()).with(
        "status",
        TranslationQueryService::text_now(
            "identity-authentication-sign-in-step-second-factor-second-factor-challenge-if-you-have-set-that",
            &[],
        ),
    ))
}
