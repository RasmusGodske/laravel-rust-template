use super::SignInRegistryFuture;

/// How a method is switched on.
#[derive(Clone, Copy)]
pub enum SignInRegistrySwitch {
    /// Ticked: it is on when `sign_in.methods` (`AUTH_METHODS`) lists its key.
    Ticked,
    /// By a rule of its own, which answers whether it is on now (its module decides: a provider is configured, say). It is not ticked.
    OwnRule(fn() -> SignInRegistryFuture<bool>),
}
