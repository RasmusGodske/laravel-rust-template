/// Where a sign-in method's last call left the person.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum SignInNext {
    /// The person is disabled or erased: nothing started.
    Refused,
    /// Every step that applies is done and the session has started; `destination` is the page the person asked for before they were sent to
    /// sign in, or the front door of the app.
    SignedIn { destination: String },
    /// A step is waiting; the person goes to its page to do it.
    StepRequired { path: String },
}

impl SignInNext {
    /// Where to send the person, or nothing when the sign-in was refused.
    pub fn destination(&self) -> Option<String> {
        match self {
            Self::Refused => None,
            Self::SignedIn { destination } => Some(destination.clone()),
            Self::StepRequired { path } => Some(path.clone()),
        }
    }
}
