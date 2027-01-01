use laravel::config::Section;

/// Where the machine paths are reached.
#[derive(Clone, Debug, Section)]
pub(in crate::modules::mcp::modules::app) struct McpConfig {
    /// The address an app (an agent in the cloud, say) reaches the machine paths by (`/api/mcp`, `/api/oauth/token`, `/api/oauth/register`, `/.well-known/…`),
    /// when it is not the one people use (`APP_URL`): a service people reach only on a private network but whose machine paths are open to the internet has two
    /// addresses. Unset: the one address does for both.
    #[env("MCP_PUBLIC_URL")]
    pub public_url: Option<String>,
}
