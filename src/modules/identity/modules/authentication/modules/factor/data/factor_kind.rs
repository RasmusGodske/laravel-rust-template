use serde::Serialize;
use ts_rs::TS;

/// The kinds of factor a person can set up.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, TS)]
#[serde(rename_all = "snake_case")]
pub enum FactorKind {
    Passkey,
    AuthenticatorCode,
    EmailCode,
    EmailLink,
}

impl FactorKind {
    pub const ALL: [Self; 4] = [Self::Passkey, Self::AuthenticatorCode, Self::EmailCode, Self::EmailLink];

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Passkey => "passkey",
            Self::AuthenticatorCode => "authenticator_code",
            Self::EmailCode => "email_code",
            Self::EmailLink => "email_link",
        }
    }

    pub fn parse(name: &str) -> Option<Self> {
        Self::ALL.into_iter().find(|kind| kind.as_str() == name)
    }

    /// The sign-in method that is this kind used to get in, if there is one. A second factor must be a different kind than the
    /// method that signed the person in: a second email link after a magic-link sign-in adds nothing.
    pub fn as_sign_in_method(self) -> Option<&'static str> {
        match self {
            Self::Passkey => Some("passkey"),
            Self::EmailLink => Some("magic_link"),
            Self::AuthenticatorCode | Self::EmailCode => None,
        }
    }
}
