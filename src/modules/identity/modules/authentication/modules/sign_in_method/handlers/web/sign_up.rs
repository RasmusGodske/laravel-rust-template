use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::{
    RegistrationOutcome, SignInMethodSignUpInput,
};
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
    let outcome = RegistrationCreationOnBehalfService::new(&guest)
        .sign_up(new_user, input.password.as_deref())
        .await?
    {
        RegistrationOutcome::Created(user_id) => {
            let Some(method_key) =
                RegistrationCreationOnBehalfService::new(&guest).key_of_the_method_taking_the_sign_up_secret()
            else {
                return Ok(Redirect::route(super::sign_in_page, ()));
            };
            let next = SignInDoorService::complete(
                &session,
                user_id,
                AuthenticationSignInMethodKind::named(method_key),
                &visitor,
            )
            .await?;
            Ok(Redirect::to(
                next.destination().unwrap_or_else(|| WebArea::App.path().to_owned()),
            ))
        }
        Follows::TellNothing => Ok(Redirect::route(super::sign_in_page, ()).with(
            "status",
            TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-sign-up-if-that-was-possible-your",
                &[],
            ),
        )),
    }
}

/// What the visitor gets after a sign-up.
#[derive(Debug, PartialEq, Eq)]
enum Follows {
    SignIn(laravel::str::Uuid, &'static str),
    /// The answer a refusal gets: whether the address is taken is not revealed, so a new address with no method to sign in with gets it too.
    TellNothing,
}

fn what_follows(outcome: RegistrationOutcome, method_taking_the_secret: Option<&'static str>) -> Follows {
    match (outcome, method_taking_the_secret) {
        (RegistrationOutcome::Created(user_id), Some(method_key)) => Follows::SignIn(user_id, method_key),
        (RegistrationOutcome::Created(_), None) | (RegistrationOutcome::Refused, _) => Follows::TellNothing,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_new_address_with_no_method_to_sign_in_with_is_answered_as_a_refusal_is() {
        let user = laravel::str::Uuid::from_u128(1);
        assert_eq!(
            what_follows(RegistrationOutcome::Created(user), None),
            what_follows(RegistrationOutcome::Refused, None)
        );
        assert_eq!(
            what_follows(RegistrationOutcome::Refused, Some("password")),
            Follows::TellNothing
        );
        assert_eq!(
            what_follows(RegistrationOutcome::Created(user), Some("password")),
            Follows::SignIn(user, "password")
        );
    }
}
