use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::PasswordSignInUpdateService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::{
    RegistrationCreationOnBehalfService, RegistrationCreationService, RegistrationOutcome,
};
use crate::modules::identity::modules::testing::data::PASSWORD;
use laravel::str::Uuid;

/// A user who can sign in by password.
pub async fn user_with_password(email: &str, admin: bool) -> Uuid {
    let outcome = if admin {
        RegistrationCreationService::create_first_admin("Test Admin", email, Some(PASSWORD))
            .await
            .unwrap()
    } else {
        // An admin invites, as the app does; the new user gets a password through the reset flow's service.
        let admin = RegistrationCreationService::create_first_admin(
            "Inviter",
            &format!("inviter-{}@example.com", laravel::str::uuid()),
            None,
        )
        .await
        .unwrap();
        let RegistrationOutcome::Created(admin_id) = admin else {
            panic!("inviter not created")
        };
        let input = serde_json::from_value(serde_json::json!({ "name": "Test User", "email": email })).unwrap();
        let outcome = RegistrationCreationOnBehalfService::new(&Actor::user(admin_id))
            .invite(input)
            .await
            .unwrap();
        if let RegistrationOutcome::Created(id) = &outcome {
            PasswordSignInUpdateService::set(*id, PASSWORD).await.unwrap();
        }
        outcome
    };
    match outcome {
        RegistrationOutcome::Created(id) => id,
        RegistrationOutcome::Refused => panic!("could not create {email}"),
    }
}
