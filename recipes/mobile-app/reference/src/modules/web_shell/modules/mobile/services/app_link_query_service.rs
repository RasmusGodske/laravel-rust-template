use serde_json::{Value, json};

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::public::handlers::web::confirm_page;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::public::handlers::web::reset_page;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::mobile::config::AppLinkConfig;

/// What the site says to the stores about which app may open its links. The links are the ones people receive by email: a magic link
/// and the link that sets or resets a password (which is how an invitation arrives).
pub(in crate::modules::web_shell::modules::mobile) struct AppLinkQueryService;

impl AppLinkQueryService {
    /// Android's Digital Asset Links document, or none until the package and a fingerprint are set.
    pub(in crate::modules::web_shell::modules::mobile) fn asset_links() -> Option<Value> {
        let config = laravel::config();
        let settings = config.section::<AppLinkConfig>();
        let fingerprints = settings.android_fingerprints();
        if settings.android_package.is_empty() || fingerprints.is_empty() {
            return None;
        }
        Some(json!([{
            "relation": ["delegate_permission/common.handle_all_urls"],
            "target": {
                "namespace": "android_app",
                "package_name": settings.android_package,
                "sha256_cert_fingerprints": fingerprints,
            },
        }]))
    }

    /// Apple's app-site association document, or none until the team and the bundle id are set.
    pub(in crate::modules::web_shell::modules::mobile) fn apple_app_site_association() -> laravel::Result<Option<Value>>
    {
        let config = laravel::config();
        let settings = config.section::<AppLinkConfig>();
        if settings.apple_team_id.is_empty() || settings.ios_bundle_id.is_empty() {
            return Ok(None);
        }
        Ok(Some(json!({
            "applinks": {
                "details": [{
                    "appIDs": [format!("{}.{}", settings.apple_team_id, settings.ios_bundle_id)],
                    "components": Self::link_paths()?
                        .into_iter()
                        .map(|path| json!({ "/": path }))
                        .collect::<Vec<_>>(),
                }],
            },
        })))
    }

    /// The paths of the links that open the app, with a wildcard where the token is.
    fn link_paths() -> laravel::Result<Vec<String>> {
        Ok(vec![
            RoutePathQueryService::of(confirm_page, "WILDCARD")?.replace("WILDCARD", "*"),
            RoutePathQueryService::of(reset_page, "WILDCARD")?.replace("WILDCARD", "*"),
        ])
    }
}
