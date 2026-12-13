use crate::modules::identity::modules::actor::Actor;
use crate::modules::mcp::modules::app::data::OauthClientRow;
use crate::modules::mcp::modules::app::services::OauthService;

/// Registering a client, for an actor: registers (a client has no sign-in: nothing to authorize).
pub(in crate::modules::mcp::modules::app) struct OauthClientCreationOnBehalfService<'a> {
    _actor: &'a Actor,
}

impl<'a> OauthClientCreationOnBehalfService<'a> {
    pub(in crate::modules::mcp::modules::app) fn new(actor: &'a Actor) -> Self {
        Self { _actor: actor }
    }

    /// Dynamic client registration for a public client. Nothing when the metadata is refused.
    pub(in crate::modules::mcp::modules::app) async fn register(
        &self,
        name: &str,
        redirect_uris: &[String],
    ) -> laravel::Result<Option<OauthClientRow>> {
        Ok(OauthService::register(name, redirect_uris)
            .await?
            .map(|client| OauthClientRow::from_model(&client)))
    }
}
