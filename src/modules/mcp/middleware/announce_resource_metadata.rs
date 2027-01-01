use laravel::http::Request;

use crate::modules::mcp::modules::app::OauthAddressQueryService;
use laravel_mcp::middleware::AddWwwAuthenticateHeader;

/// Points the `401` challenge at the OAuth server's metadata. Called once, when the app is configured.
pub fn announce_resource_metadata() {
    AddWwwAuthenticateHeader::resolve_resource_metadata_url_using(Some(|_: &Request| {
        Some(format!(
            "{}/.well-known/oauth-protected-resource",
            OauthAddressQueryService::machines()
        ))
    }));
}
