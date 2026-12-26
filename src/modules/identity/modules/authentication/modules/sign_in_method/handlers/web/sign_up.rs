use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::{
    RegistrationOutcome, SignInMethodSignUpInput,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::SignInMethodQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::on_behalf::RegistrationCreationOnBehalfService;
use crate::modules::identity::modules::authentication::{AuthenticationSignInMethodKind, SignInDoorService, Visitor};
use crate::modules::identity::modules::user::UserNewInput;
use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

pub async fn sign_up(
    session: Session,
    visitor: Visitor,
    Valid(input): Valid<SignInMethodSignUpInput>,
) -> laravel::Result<Redirect> {
    let new_user: UserNewInput =
        serde_json::from_value(serde_json::json!({ "name": input.name, "email": input.email }))?;
    let guest = Actor::anonymous();
    match RegistrationCreationOnBehalfService::new(&guest)
        .sign_up(new_user, input.password.as_deref())
        .await?
    {
        RegistrationOutcome::Created(user_id) => {
            let Some(proof) = SignInMethodQueryService::proof_of_a_sign_up() else {
                return Ok(Redirect::route(super::sign_in_page, ()));
            };
            let next = SignInDoorService::complete(
                &session,
                user_id,
                AuthenticationSignInMethodKind::named(proof),
                &visitor,
            )
            .await?;
            Ok(Redirect::to(
                next.destination().unwrap_or_else(|| WebArea::App.path().to_owned()),
            ))
        }
        // Whether the email is taken is not revealed.
        RegistrationOutcome::Refused => Ok(Redirect::route(super::sign_in_page, ()).with(
            "status",
            TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-up-if-that-was-possible-your",
                &[],
            ),
        )),
    }
}
