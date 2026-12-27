use serde::Serialize;
use ts_rs::TS;

use super::AuthenticationSignInMethodKind;
use crate::modules::identity::modules::authentication::models::UserSession;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

/// One signed-in device.
#[derive(Clone, Debug, Serialize, TS)]
pub struct AuthenticationSessionRow {
    pub id: String,
    pub method: AuthenticationSignInMethodKind,
    /// The method in a person's words.
    pub method_label: String,
    /// What signed in, in a person's words: the browser and the system ("Firefox on Linux"); empty when the sign-in sent no user agent.
    pub device: String,
    /// Where the sign-in came from, as the server saw it (an address): a place name needs a location lookup this service does not have; empty when unknown.
    pub ip_address: String,
    pub last_seen_at: String,
    pub current: bool,
}

impl AuthenticationSessionRow {
    /// None for a session whose method this version does not know: it is not shown rather than shown wrongly.
    pub(in crate::modules::identity::modules::authentication) fn from_model(
        row: &UserSession,
        current: Option<&str>,
    ) -> Option<Self> {
        let method = AuthenticationSignInMethodKind::parse(&row.method)?;
        Some(Self {
            id: row.id.to_string(),
            method_label: SignInRegistryQueryService::all()
                .into_iter()
                .find(|registration| registration.key == method.as_str())
                .map(|registration| (registration.setting)().label)?,
            method,
            device: device_of(row.user_agent.as_deref()),
            ip_address: row.ip_address.clone().unwrap_or_default(),
            last_seen_at: row.last_seen_at.to_string(),
            current: current == Some(row.id.to_string().as_str()),
        })
    }
}

/// The browser and the system a user agent names, in a person's words. Known browsers and systems only: anything else is left out rather than guessed.
fn device_of(user_agent: Option<&str>) -> String {
    let Some(agent) = user_agent.map(str::trim).filter(|agent| !agent.is_empty()) else {
        return String::new();
    };
    // Order matters: Edge and Opera say Chrome too, Chrome says Safari too.
    let browser = [
        ("Edg/", "Edge"),
        ("OPR/", "Opera"),
        ("Firefox/", "Firefox"),
        ("SamsungBrowser/", "Samsung Internet"),
        ("Chrome/", "Chrome"),
        ("CriOS/", "Chrome"),
        ("Safari/", "Safari"),
    ]
    .into_iter()
    .find(|(token, _)| agent.contains(token))
    .map(|(_, name)| name);
    // iPhone and iPad say "like Mac OS X", Android says Linux: the more specific first.
    let system = [
        ("iPhone", "iPhone"),
        ("iPad", "iPad"),
        ("Android", "Android"),
        ("Windows", "Windows"),
        ("Mac OS X", "macOS"),
        ("CrOS", "ChromeOS"),
        ("Linux", "Linux"),
    ]
    .into_iter()
    .find(|(token, _)| agent.contains(token))
    .map(|(_, name)| name);
    match (browser, system) {
        (Some(browser), Some(system)) => format!("{browser} on {system}"),
        (Some(only), None) | (None, Some(only)) => only.to_owned(),
        (None, None) => String::new(),
    }
}
