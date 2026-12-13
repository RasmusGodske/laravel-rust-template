use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::services::OauthMetadataQueryService;

/// What this server says about itself, for an actor. A client has no sign-in: anyone may read it, so nothing is authorized.
pub(in crate::modules::mcp::modules::app) struct OauthMetadataQueryOnBehalfService<'a> {
    _actor: &'a Actor,
}

impl<'a> OauthMetadataQueryOnBehalfService<'a> {
    pub(in crate::modules::mcp::modules::app) fn new(actor: &'a Actor) -> Self {
        Self { _actor: actor }
    }

    /// The resource this server protects.
    pub(in crate::modules::mcp::modules::app) fn protected_resource(&self) -> Value {
        OauthMetadataQueryService::protected_resource()
    }

    /// The authorization server's endpoints.
    pub(in crate::modules::mcp::modules::app) fn authorization_server(&self) -> laravel::Result<Value> {
        OauthMetadataQueryService::authorization_server()
    }
}
