use laravel::prelude::*;
use laravel::validation::InvalidInput;

use super::sign_in::SIGN_IN_REFUSED;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::{SignInNext, Visitor};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::PasswordSignInInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::on_behalf::PasswordVerifyQueryOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::mobile_sign_in_page;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

/// Signing in with a password from the phone's page: the same check, and the phone's front door afterwards.
pub async fn mobile_sign_in(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<PasswordSignInInput>,
) -> laravel::Result<Redirect> {
    let guest = Actor::anonymous();
    let next = PasswordVerifyQueryOnBehalfService::new(&guest)
        .sign_in(&session, &visitor, &input.email, &input.password)
        .await?;
    match next {
        SignInNext::SignedIn { .. } => return Ok(Redirect::to(WebArea::MobileApp.path())),
        SignInNext::StepRequired { path } => return Ok(Redirect::to(&path)),
        SignInNext::Refused => {}
    }
    Ok(Redirect::route(mobile_sign_in_page, ())
        .with_errors(InvalidInput::new().with("password", TranslationQueryService::text_now(SIGN_IN_REFUSED, &[]))))
}
