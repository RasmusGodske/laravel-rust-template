/// What a code was sent for. A code works only for the purpose it was made for.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) enum EmailCodePurpose {
    Setup,
    Verify,
}

impl EmailCodePurpose {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::email_code) fn as_str(
        self,
    ) -> &'static str {
        match self {
            Self::Setup => "setup",
            Self::Verify => "verify",
        }
    }
}
