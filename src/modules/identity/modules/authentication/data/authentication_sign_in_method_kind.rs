use serde::{Serialize, Serializer};
use ts_rs::TS;

use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

/// The way someone proved who they are: a registered method's key. Stored with the session and in the sign-in log. It names no method: each method makes its own
/// with `named` and the key it registers under, and a stored name is read back only while a method with that key is registered.
#[derive(Clone, Copy, Debug, PartialEq, Eq, TS)]
#[ts(type = "string")]
pub struct AuthenticationSignInMethodKind(&'static str);

impl AuthenticationSignInMethodKind {
    #[must_use]
    pub const fn named(key: &'static str) -> Self {
        Self(key)
    }

    #[must_use]
    pub fn as_str(self) -> &'static str {
        self.0
    }

    /// The method a stored name stands for, or none for a name no registered method has (a method whose module was deleted, or a name this version does not know).
    #[must_use]
    pub fn parse(name: &str) -> Option<Self> {
        SignInRegistryQueryService::all()
            .into_iter()
            .find(|registration| registration.key == name)
            .map(|registration| Self(registration.key))
    }
}

impl Serialize for AuthenticationSignInMethodKind {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        serializer.serialize_str(self.0)
    }
}
