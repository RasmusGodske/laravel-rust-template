use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::data::EmailCodeInput;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::services::on_behalf::EmailCodeSetupCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::factor::{FactorContext, FactorError};
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};

/// Checks the typed code and sets email codes up as a factor.
pub async fn confirm_setup(
    actor: Actor,
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<EmailCodeInput>,
) -> laravel::Result<Redirect> {
    let current = CurrentSessionQueryService::of(&session).await?;
    let ctx = FactorContext {
        attempt_id: None,
        session_id: current.as_ref().map(|current| current.id),
        ip: visitor.ip.clone(),
    };
    match EmailCodeSetupCreationOnBehalfService::new(&actor)
        .confirm(current.as_ref(), &ctx, &input.code)
        .await
    {
        Ok(_) => Ok(Redirect::route(security_factors, ()).with(
            "status",
            TranslationQueryService::text_now(
                "identity-authentication-factor-email-code-confirm-setup-email-codes-are-set-up",
                &[],
            ),
        )),
        Err(FactorError::Invalid) => Ok(Redirect::route(security_factors, ()).with(
            "problem",
            TranslationQueryService::text_now(
                "identity-authentication-factor-email-code-confirm-setup-that-code-did-not-work",
                &[],
            ),
        )),
        Err(error) => Err(error.into()),
    }
}
