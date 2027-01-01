use laravel::prelude::Session;

use crate::modules::support::modules::runtime::modules::web_areas::WebArea;

/// Where a person was going when they were sent to sign in, so that signing in takes them there and not to the front door. Only an address inside the
/// signed-in area is ever kept or used: a sign-in never sends a person to another site, whatever was asked.
pub(in crate::modules::identity::modules::authentication) struct SignInIntendedService;

const SESSION_KEY: &str = "sign_in_intended";
const MAX_PATH_BYTES: usize = 2048;

impl SignInIntendedService {
    /// Keeps the address (path and query) a signed-out visitor asked for, when it is one inside the signed-in area.
    pub(in crate::modules::identity::modules::authentication) fn remember(session: &Session, path_and_query: &str) {
        if Self::is_inside_the_app(path_and_query) {
            session.put(SESSION_KEY, path_and_query.to_owned());
        }
    }

    /// Where the person goes now they are signed in: what they asked for, once, or the front door.
    pub(in crate::modules::identity::modules::authentication) fn take(session: &Session) -> String {
        let asked = session.get::<String>(SESSION_KEY);
        session.forget(SESSION_KEY);
        asked
            .filter(|path| Self::is_inside_the_app(path))
            .unwrap_or_else(|| WebArea::App.path().to_owned())
    }

    /// The signed-in area's own path: `/app` or below it. Nothing with a scheme, a host, a second slash at the start, a backslash or a control character.
    fn is_inside_the_app(path_and_query: &str) -> bool {
        let app = WebArea::App.path();
        let below = path_and_query
            .strip_prefix(app)
            .is_some_and(|rest| rest.is_empty() || rest.starts_with(['/', '?', '#']));
        below && path_and_query.len() <= MAX_PATH_BYTES && !path_and_query.contains(['\\', '\r', '\n', '\0'])
    }
}

#[cfg(test)]
mod tests {
    use super::SignInIntendedService;

    #[test]
    fn only_an_address_inside_the_signed_in_area_is_kept() {
        for kept in [
            "/app",
            "/app/cars",
            "/app/oauth/authorize?client_id=a&state=1",
            "/app/cars#top",
        ] {
            assert!(
                SignInIntendedService::is_inside_the_app(kept),
                "{kept} is inside the app"
            );
        }
        for refused in [
            "",
            "/",
            "/auth/sign-in",
            "/application",
            "//evil.example/app",
            "https://evil.example/app/cars",
            "/app\\evil",
            "/app/cars\r\nSet-Cookie: x=1",
            "/app/cars\0",
            "/mobile/app",
        ] {
            assert!(
                !SignInIntendedService::is_inside_the_app(refused),
                "{refused:?} is not kept"
            );
        }
        assert!(!SignInIntendedService::is_inside_the_app(&format!(
            "/app/cars?q={}",
            "a".repeat(3000)
        )));
    }
}
