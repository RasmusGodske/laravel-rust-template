/// One area of the web app. The prefix is written here and nowhere else.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum WebArea {
    /// Signing in: public, throttled.
    Auth,
    /// The signed-in app.
    App,
    /// The old administration's addresses, which only redirect into the app.
    Admin,
    /// Tools that run only where the app runs locally.
    Dev,
    /// The mobile area, which holds `MobileAuth` and `MobileApp`.
    Mobile,
    /// Signing in on the phone: public, throttled.
    MobileAuth,
    /// The signed-in app on the phone.
    MobileApp,
}

impl WebArea {
    /// The area's own segment, as the barrel that sets it writes it: `/app`, and `/auth` inside the mobile area.
    #[must_use]
    pub fn segment(self) -> &'static str {
        match self {
            Self::Auth | Self::MobileAuth => "/auth",
            Self::App | Self::MobileApp => "/app",
            Self::Admin => "/adm",
            Self::Dev => "/dev",
            Self::Mobile => "/mobile",
        }
    }

    /// The whole path of the area's front door: `/mobile/app`.
    #[must_use]
    pub fn path(self) -> &'static str {
        match self {
            Self::MobileAuth => "/mobile/auth",
            Self::MobileApp => "/mobile/app",
            other => other.segment(),
        }
    }
}
