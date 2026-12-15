use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::services::SecondFactorQueryService;
use crate::modules::identity::modules::authentication::{SignInAttemptInfo, SignInStepFuture, SignInStepRegistration};
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::role_handlers::web::second_factor_page;

/// The step's key, stored on the attempt once done.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor) const SECOND_FACTOR_STEP: &str = "second_factor";

fn needed<'a>(attempt: &'a SignInAttemptInfo) -> SignInStepFuture<'a, laravel::Result<bool>> {
    Box::pin(async move { SecondFactorQueryService::needed(attempt).await })
}

fn path() -> String {
    RoutePathQueryService::of(second_factor_page, ()).unwrap_or_else(|_| "/auth/second-factor".to_owned())
}

inventory::submit! {
    SignInStepRegistration { key: SECOND_FACTOR_STEP, order: 10, needed, path }
}
