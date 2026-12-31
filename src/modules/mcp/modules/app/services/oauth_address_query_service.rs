use crate::modules::mcp::modules::app::config::McpConfig;

/// The two addresses the service is reached by: people's, and the one for machines (the MCP endpoint and the OAuth paths of an app).
pub struct OauthAddressQueryService;

impl OauthAddressQueryService {
    /// The address people use, which is where the page that asks a person to allow an app is (`APP_URL`), without a trailing slash.
    #[must_use]
    pub fn people() -> String {
        laravel::config().app.url.trim_end_matches('/').to_owned()
    }

    /// The address an app reaches the machine paths by: `MCP_PUBLIC_URL` when it is set, else the people's.
    #[must_use]
    pub fn machines() -> String {
        laravel::config()
            .section::<McpConfig>()
            .public_url
            .as_deref()
            .map(|address| address.trim().trim_end_matches('/'))
            .filter(|address| !address.is_empty())
            .map_or_else(Self::people, str::to_owned)
    }
}
