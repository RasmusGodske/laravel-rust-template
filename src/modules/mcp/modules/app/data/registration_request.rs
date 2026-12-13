use serde::Deserialize;

#[derive(Deserialize)]
pub struct RegistrationRequest {
    #[serde(default)]
    pub(in crate::modules::mcp::modules::app) client_name: String,
    #[serde(default)]
    pub(in crate::modules::mcp::modules::app) redirect_uris: Vec<String>,
}
