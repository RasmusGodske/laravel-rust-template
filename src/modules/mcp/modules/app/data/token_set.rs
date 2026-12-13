/// The tokens a client receives. Shown once: only their hashes are kept.
#[derive(Debug, serde::Serialize)]
pub(in crate::modules::mcp::modules::app) struct TokenSet {
    pub(in crate::modules::mcp::modules::app) access_token: String,
    pub(in crate::modules::mcp::modules::app) token_type: &'static str,
    pub(in crate::modules::mcp::modules::app) expires_in: i64,
    pub(in crate::modules::mcp::modules::app) refresh_token: String,
}
