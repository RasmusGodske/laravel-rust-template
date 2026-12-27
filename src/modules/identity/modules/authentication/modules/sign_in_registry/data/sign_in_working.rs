/// Whether a method works now, and if not why, in words a person reads.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum SignInWorking {
    Yes,
    No { reason: String },
}

impl SignInWorking {
    #[must_use]
    pub fn works(&self) -> bool {
        matches!(self, Self::Yes)
    }
}
