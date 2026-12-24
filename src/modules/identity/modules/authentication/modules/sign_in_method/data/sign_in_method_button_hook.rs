use std::future::Future;
use std::pin::Pin;

use super::SignInMethodButton;

/// What a method answers when the sign-in page asks it: its buttons, and where to send the person at once (nothing when it should not).
pub type SignInMethodButtonFuture<T> = Pin<Box<dyn Future<Output = laravel::Result<T>> + Send>>;

/// A method that adds buttons to the sign-in page (one per OpenID Connect provider, say) registers itself here, so the page knows no such method and
/// removing the method's module leaves the page as it was.
pub struct SignInMethodButtonHook {
    /// The buttons to show, when the method is on.
    pub buttons: fn() -> SignInMethodButtonFuture<Vec<SignInMethodButton>>,
    /// Where the sign-in page sends the person straight away, when the method says it should (a single provider that is the only way in, and the
    /// setting says so).
    pub go_straight: fn() -> SignInMethodButtonFuture<Option<String>>,
}

inventory::collect!(SignInMethodButtonHook);
