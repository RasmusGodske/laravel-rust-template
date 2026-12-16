use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::PasswordResetInput;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::services::on_behalf::PasswordResetUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

pub async fn reset(
    Params(token): Params<String>,
    Valid(input): Valid<PasswordResetInput>,
) -> laravel::Result<Redirect> {
    let status = if PasswordResetUpdateOnBehalfService::new(&Actor::anonymous())
        .reset(&token, &input.password)
        .await?
    {
        "identity-authentication-sign-in-method-password-reset-password-changed"
    } else {
        "identity-authentication-sign-in-method-password-reset-link-refused"
    };
    Ok(Redirect::route(sign_in_page, ()).with("status", TranslationQueryService::text_now(status, &[])))
}
