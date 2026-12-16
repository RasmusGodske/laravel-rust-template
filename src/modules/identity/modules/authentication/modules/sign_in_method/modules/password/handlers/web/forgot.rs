use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::PasswordForgotInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::on_behalf::PasswordResetCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

const RESET_SENT: &str = "identity-authentication-sign-in-method-password-forgot-if-that-email-belongs-to";

pub async fn forgot(Valid(input): Valid<PasswordForgotInput>) -> laravel::Result<Redirect> {
    PasswordResetCreationOnBehalfService::new(&Actor::anonymous())
        .request(&input.email)
        .await?;
    Ok(Redirect::route(sign_in_page, ()).with("status", TranslationQueryService::text_now(RESET_SENT, &[])))
}
