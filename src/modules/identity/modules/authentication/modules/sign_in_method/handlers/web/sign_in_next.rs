use laravel::http::Response;
use laravel::prelude::*;

use super::sign_in_page::EMAIL_KEY;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::{
    SignInMethodNextAnswer, SignInMethodNextInput,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::services::on_behalf::SignInMethodNextQueryOnBehalfService;

/// The first step of an email-first sign-in page: a method may send the address straight to its provider; otherwise the address is kept in the session and the
/// page shows the ways that take it. The answer depends on the address's domain and the configuration only, never on whether an account exists.
pub async fn sign_in_next(session: Session, Valid(input): Valid<SignInMethodNextInput>) -> laravel::Result<Response> {
    match SignInMethodNextQueryOnBehalfService::new(&Actor::anonymous())
        .answer(&input.email)
        .await?
    {
        SignInMethodNextAnswer::GoTo(address) => {
            // Kept, so that a provider that cannot be reached (or Back) brings the person back to the step they were on, with the address.
            session.put(EMAIL_KEY, input.email);
            // The page asked through Inertia, and the provider is another page altogether: the whole window goes there.
            Ok(Response::new(laravel::inertia::location(&address)?))
        }
        SignInMethodNextAnswer::ChooseAWay => {
            session.put(EMAIL_KEY, input.email);
            Ok(Response::new(Redirect::route(super::sign_in_page, ())))
        }
    }
}
