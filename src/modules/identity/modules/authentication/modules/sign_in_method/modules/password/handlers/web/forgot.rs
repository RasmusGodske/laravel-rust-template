use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::PasswordForgotInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::on_behalf::PasswordResetCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

const RESET_SENT: &str = "If that email belongs to an account, a link to choose a new password is on its way.";

pub async fn forgot(Valid(input): Valid<PasswordForgotInput>) -> laravel::Result<Redirect> {
    PasswordResetCreationOnBehalfService::new(&Actor::anonymous())
        .request(&input.email)
        .await?;
    Ok(Redirect::route(sign_in_page, ()).with("status", RESET_SENT))
}
