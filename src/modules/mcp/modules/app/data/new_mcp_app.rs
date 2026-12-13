use laravel::str::Uuid;
use laravel::time::Timestamp;

/// What a new connection is made from.
pub(in crate::modules::mcp::modules::app) struct NewMcpApp<'a> {
    pub(in crate::modules::mcp::modules::app) user_id: Uuid,
    pub(in crate::modules::mcp::modules::app) client_id: Uuid,
    pub(in crate::modules::mcp::modules::app) name: &'a str,
    pub(in crate::modules::mcp::modules::app) access_hash: &'a str,
    pub(in crate::modules::mcp::modules::app) access_expires_at: Timestamp,
    pub(in crate::modules::mcp::modules::app) refresh_hash: &'a str,
    pub(in crate::modules::mcp::modules::app) refresh_expires_at: Timestamp,
}
