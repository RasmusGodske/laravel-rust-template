use crate::modules::mcp::modules::app::models::OauthClient;

/// A registered client, as plain data.
pub(in crate::modules::mcp::modules::app) struct OauthClientRow {
    pub(in crate::modules::mcp::modules::app) id: String,
    pub(in crate::modules::mcp::modules::app) name: String,
}

impl OauthClientRow {
    pub(in crate::modules::mcp::modules::app) fn from_model(client: &OauthClient) -> Self {
        Self {
            id: client.id.to_string(),
            name: client.name.clone(),
        }
    }
}
