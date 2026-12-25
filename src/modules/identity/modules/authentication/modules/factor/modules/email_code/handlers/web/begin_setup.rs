use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::services::on_behalf::EmailCodeSetupCreationOnBehalfService;
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;

/// Sends the code that proves the inbox when the person sets email codes up.
pub async fn begin_setup(actor: Actor) -> laravel::Result<Redirect> {
    EmailCodeSetupCreationOnBehalfService::new(&actor).begin().await?;
    Ok(Redirect::route(security_factors, ()).with(
        "status",
        TranslationQueryService::text_now(
            "identity-authentication-factor-email-code-begin-setup-we-sent-a-code-to",
            &[],
        ),
    ))
}
