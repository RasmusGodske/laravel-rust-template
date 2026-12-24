use std::future::Future;
use std::pin::Pin;

use super::SignInSettingMethod;

/// What a method answers when asked whether it is on by its own rule.
pub type SignInSettingStateFuture = Pin<Box<dyn Future<Output = laravel::Result<bool>> + Send>>;

/// A sign-in method registers itself here, where it lives: its key, its label, and its own page if it has one. The overview lists what is registered and
/// knows no method by name, so removing a method's module leaves the overview, and the other methods, as they were.
pub struct SignInSettingMethodHook {
    /// Where the method stands among the others in the overview: lower first.
    pub order: u32,
    pub method: fn() -> SignInSettingMethod,
    /// `None`: the method is switched on or off by the setting `sign_in.methods`. `Some`: it is not ticked at all, it is on by its own rule (OpenID Connect:
    /// at least one provider is active), and this answers whether it is on now.
    pub own_state: Option<fn() -> SignInSettingStateFuture>,
    /// Whether an account made by signing up can sign in with this method (a password, a link), so signing up is only open while one of them is on.
    pub accounts_by_sign_up_use_it: bool,
}

inventory::collect!(SignInSettingMethodHook);
