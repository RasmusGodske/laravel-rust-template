use serde::{Deserialize, Serialize};
use ts_rs::TS;

/// Who the native shell says it is: the User-Agent token `AppShell/<version> (<platform>[; staging])` it adds to every request.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize, TS)]
pub struct WebShellMobileAppShell {
    pub version: String,
    /// `android` or `ios`.
    pub platform: String,
    /// The second app of the project, installed next to the first and sent only to testers.
    pub staging: bool,
}

impl WebShellMobileAppShell {
    /// The shell a User-Agent names, or none for a browser and for a token this version does not understand.
    #[must_use]
    pub fn parse(user_agent: &str) -> Option<Self> {
        let (_, rest) = user_agent.split_once("AppShell/")?;
        let (version, rest) = rest.split_once(" (")?;
        let (inside, _) = rest.split_once(')')?;
        let mut parts = inside.split(';').map(str::trim);
        let platform = parts.next().filter(|platform| matches!(*platform, "android" | "ios"))?;
        let staging = parts.any(|part| part == "staging");
        if version.is_empty()
            || !version
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '+'))
        {
            return None;
        }
        Some(Self {
            version: version.to_owned(),
            platform: platform.to_owned(),
            staging,
        })
    }
}

#[cfg(test)]
mod tests {
    use super::WebShellMobileAppShell;

    #[test]
    fn a_shell_user_agent_is_read_and_a_browser_is_not() {
        let shell =
            WebShellMobileAppShell::parse("Mozilla/5.0 (Linux; Android 15) Chrome/130 AppShell/2026.12.14.2 (android)");
        assert_eq!(
            shell,
            Some(WebShellMobileAppShell {
                version: "2026.12.14.2".into(),
                platform: "android".into(),
                staging: false
            })
        );
        let staging = WebShellMobileAppShell::parse("Mozilla/5.0 AppShell/1.0.0 (ios; staging)").unwrap();
        assert!(staging.staging);
        assert_eq!(staging.platform, "ios");
        assert_eq!(
            WebShellMobileAppShell::parse("Mozilla/5.0 (Macintosh) Safari/605"),
            None
        );
        assert_eq!(WebShellMobileAppShell::parse("AppShell/1.0.0 (windows)"), None);
        assert_eq!(WebShellMobileAppShell::parse("AppShell/ (ios)"), None);
    }
}
