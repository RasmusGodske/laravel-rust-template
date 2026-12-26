use super::SignInRegistryFuture;

/// How a method is switched on.
#[derive(Clone, Copy)]
pub enum SignInRegistrySwitch {
    /// Ticked: it is on when `sign_in.methods` (`AUTH_METHODS`) lists its key.
    Ticked,
    /// By a rule of its own, which answers whether it is on now (OpenID Connect: at least one provider is active). It is not ticked.
    OwnRule(fn() -> SignInRegistryFuture<bool>),
}
