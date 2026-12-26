use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;
use laravel::validation::InvalidInput;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::Visitor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::PasswordSignInInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::on_behalf::PasswordVerifyQueryOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

/// The same answer whether or not the email is known.
pub(super) const SIGN_IN_REFUSED: &str =
    "identity-authentication-sign-in-method-password-sign-in-that-email-and-password-do";

pub async fn sign_in(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<PasswordSignInInput>,
) -> laravel::Result<Redirect> {
    let guest = Actor::anonymous();
    let next = PasswordVerifyQueryOnBehalfService::new(&guest)
        .sign_in(&session, &visitor, &input.email, &input.password)
        .await?;
    if let Some(to) = next.destination() {
        return Ok(Redirect::to(&to));
    }
    // A refusal names no field that is wrong (an unknown email and a wrong password answer alike), so it stands at the password field, where the person types the secret.
    Ok(Redirect::route(sign_in_page, ())
        .with_errors(InvalidInput::new().with("password", TranslationQueryService::text_now(SIGN_IN_REFUSED, &[]))))
}
