use serde::Serialize;
use ts_rs::TS;

/// The ways someone proves who they are. Stored with the session and in the sign-in log.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "snake_case")]
pub enum AuthenticationSignInMethodKind {
    Password,
    MagicLink,
    Oidc,
    Passkey,
}

impl AuthenticationSignInMethodKind {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Password => "password",
            Self::MagicLink => "magic_link",
            Self::Oidc => "oidc",
            Self::Passkey => "passkey",
        }
    }

    /// The method a stored name stands for, or none for a name this version does not know.
    pub fn parse(name: &str) -> Option<Self> {
        [Self::Password, Self::MagicLink, Self::Oidc, Self::Passkey]
            .into_iter()
            .find(|kind| kind.as_str() == name)
    }
}
