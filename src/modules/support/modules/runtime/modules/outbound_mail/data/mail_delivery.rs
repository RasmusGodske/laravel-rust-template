/// Where mail goes now, as the sign-in methods that depend on it need to know.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum MailDelivery {
    /// The mailer sends it to the person's inbox.
    Sent,
    /// The fake driver keeps it in the local inbox page (development and tests): a person at the keyboard can read it there, nobody else gets it.
    KeptInDevelopmentInbox,
    /// The mailer only writes it to a log: nobody gets it. Holds the mailer's name (`MAIL_MAILER`).
    NotSent { mailer: String },
}

impl MailDelivery {
    /// Whether a person can receive what is sent: really sent, or kept where a developer reads it.
    #[must_use]
    pub fn arrives(&self) -> bool {
        !matches!(self, Self::NotSent { .. })
    }
}
