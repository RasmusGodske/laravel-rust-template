use std::future::Future;
use std::pin::Pin;

use super::SignInAttemptInfo;

/// The answer of a step's question, which may ask the database.
pub type SignInStepFuture<'a, T> = Pin<Box<dyn Future<Output = T> + Send + 'a>>;

/// How a module adds a step to every sign-in: submit one of these with `inventory::submit!`.
/// A step answers two questions, "does this person need me?" and, through the attempt, "is it done?": the attempt remembers
/// the keys of the steps done, and `SignInStepCompletionService::complete` is how a step says it is.
pub struct SignInStepRegistration {
    /// The step's name, stored on the attempt once done.
    pub key: &'static str,
    /// Steps run in this order, lowest first.
    pub order: i32,
    /// Whether this person must do the step before they get in.
    pub needed: for<'a> fn(&'a SignInAttemptInfo) -> SignInStepFuture<'a, laravel::Result<bool>>,
    /// The page where the person does the step.
    pub path: fn() -> String,
}

inventory::collect!(SignInStepRegistration);
