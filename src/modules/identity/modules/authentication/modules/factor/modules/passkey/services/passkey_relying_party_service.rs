/// Who the passkeys belong to: the app's own site. Origin and relying party id come from `APP_URL`, so a passkey made for one site never works on another.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyRelyingPartyService;

impl PasskeyRelyingPartyService {
    /// The origin the browser reports in the client data: scheme, host and port, no path.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn origin() -> String {
        laravel::config().app.url.trim_end_matches('/').to_owned()
    }

    /// The host of the app: the relying party id.
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn id() -> String {
        let origin = Self::origin();
        let host = origin.split_once("://").map_or(origin.as_str(), |(_, rest)| rest);
        let host = host.split('/').next().unwrap_or(host);
        host.split(':').next().unwrap_or(host).to_owned()
    }

    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) fn name() -> String {
        laravel::config().app.name.clone()
    }
}
