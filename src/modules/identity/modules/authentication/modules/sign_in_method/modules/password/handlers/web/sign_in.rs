use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::Visitor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::PasswordSignInInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::on_behalf::PasswordVerifyQueryOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;
use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

/// The same answer whether or not the email is known.
pub(super) const SIGN_IN_REFUSED: &str = "That email and password do not match.";

pub async fn sign_in(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<PasswordSignInInput>,
) -> laravel::Result<Redirect> {
    let guest = Actor::anonymous();
    if PasswordVerifyQueryOnBehalfService::new(&guest)
        .sign_in(&session, &visitor, &input.email, &input.password)
        .await?
    {
        return Ok(Redirect::to(WebArea::App.path()));
    }
    Ok(Redirect::route(sign_in_page, ()).with("status", SIGN_IN_REFUSED))
}
