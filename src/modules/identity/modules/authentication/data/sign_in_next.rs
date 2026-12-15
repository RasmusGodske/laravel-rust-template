use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

/// Where a sign-in method's last call left the person.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum SignInNext {
    /// The person is disabled or erased: nothing started.
    Refused,
    /// Every step that applies is done and the session has started.
    SignedIn,
    /// A step is waiting; the person goes to its page to do it.
    StepRequired { path: String },
}

impl SignInNext {
    /// Where to send the person, or nothing when the sign-in was refused.
    pub fn destination(&self) -> Option<String> {
        match self {
            Self::Refused => None,
            Self::SignedIn => Some(WebArea::App.path().to_owned()),
            Self::StepRequired { path } => Some(path.clone()),
        }
    }
}
