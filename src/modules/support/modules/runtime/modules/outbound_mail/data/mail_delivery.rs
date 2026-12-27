/// Where mail goes now, as the sign-in methods that depend on it need to know.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum MailDelivery {
    /// The mailer sends it to the person's inbox.
    Sent,
    /// The fake driver keeps it in the local inbox page (development and tests): a person at the keyboard can read it there, nobody else gets it.
    KeptInDevelopmentInbox,
    /// Nobody gets it: the mailer only writes a log, or the fake driver keeps it in an inbox where the app runs in production. Holds why, as a short phrase naming the
    /// variable (`MAIL_MAILER is log`).
    NotSent { because: String },
}

impl MailDelivery {
    /// Whether a person can receive what is sent: really sent, or kept where a developer reads it.
    #[must_use]
    pub fn arrives(&self) -> bool {
        !matches!(self, Self::NotSent { .. })
    }
}

impl MailDelivery {
    /// Where mail goes for a setup: the fake driver or not, whether the app runs in production, the default mailer's name, and the mailers it falls back to when
    /// it is a failover (none otherwise). A failover sends when any mailer it names does; only the `log` mailer does not.
    #[must_use]
    pub fn of_setup(
        uses_fake: bool,
        production: bool,
        default_mailer: &str,
        failover_mailers: Option<&[String]>,
    ) -> Self {
        let sends = |name: &str| name != "log";
        if uses_fake {
            // The development inbox is for the machine of a developer: where the app runs in production, a message kept there reaches nobody.
            return if production {
                Self::NotSent {
                    because: "MAIL_DRIVER is fake in production".to_owned(),
                }
            } else {
                Self::KeptInDevelopmentInbox
            };
        }
        let sent = match failover_mailers {
            Some(names) => names.iter().any(|name| sends(name)),
            None => sends(default_mailer),
        };
        if sent {
            Self::Sent
        } else {
            Self::NotSent {
                because: format!("MAIL_MAILER is {default_mailer}"),
            }
        }
    }
}
