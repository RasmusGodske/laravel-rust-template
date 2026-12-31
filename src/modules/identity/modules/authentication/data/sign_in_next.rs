/// Where a sign-in method's last call left the person.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum SignInNext {
    /// The person is disabled or erased: nothing started.
    Refused,
    /// Every step that applies is done and the session has started; `to` is where the person was going when they were sent to sign in, or the
    /// front door of the app.
    SignedIn { to: String },
    /// A step is waiting; the person goes to its page to do it.
    StepRequired { path: String },
}

impl SignInNext {
    /// Where to send the person, or nothing when the sign-in was refused.
    pub fn destination(&self) -> Option<String> {
        match self {
            Self::Refused => None,
            Self::SignedIn { to } => Some(to.clone()),
            Self::StepRequired { path } => Some(path.clone()),
        }
    }
}
