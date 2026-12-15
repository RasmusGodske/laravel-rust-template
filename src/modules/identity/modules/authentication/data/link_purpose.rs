/// What a link is for. A link works only for the purpose it was made for.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LinkPurpose {
    SignIn,
    PasswordReset,
    /// Proves the email link factor for a sign-in step or a step-up.
    SecondFactor,
}

impl LinkPurpose {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::SignIn => "sign_in",
            Self::PasswordReset => "password_reset",
            Self::SecondFactor => "second_factor",
        }
    }
}
