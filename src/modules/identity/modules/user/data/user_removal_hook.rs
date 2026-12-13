use std::future::Future;
use std::pin::Pin;

use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;

/// What a step may return: it finishes or fails.
pub type UserRemovalFuture<'a> = Pin<Box<dyn Future<Output = laravel::Result<()>> + Send + 'a>>;

/// A step another module takes when a user is disabled or erased (revoke their sessions, forget their sign-in methods).
/// The user module does not know those modules: they register a hook, and the deletion on-behalf service runs every one.
pub struct UserRemovalHook {
    /// Runs after the user is written. `erased` is true when the user is erased, not only disabled.
    pub step: for<'a> fn(&'a Actor, Uuid, bool) -> UserRemovalFuture<'a>,
}

inventory::collect!(UserRemovalHook);
