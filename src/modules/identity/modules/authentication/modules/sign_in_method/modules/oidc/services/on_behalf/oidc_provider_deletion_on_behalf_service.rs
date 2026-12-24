use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderRecordError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationService, OidcProviderDeletionService, OidcProviderQueryService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Removing providers for an actor. The links of people to it stay: they hang on the key.
pub struct OidcProviderDeletionOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> OidcProviderDeletionOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor remove providers at all?
    pub async fn delete_any_check(&self) -> ActionCheck {
        OidcAuthorizationService::may_delete_any_oidc_provider(self.actor).await
    }

    pub async fn delete(&self, key: &str) -> Result<(), OidcProviderRecordError> {
        if let Some(refusal) = self.delete_any_check().await.refusal {
            return Err(OidcProviderRecordError::Refused(refusal));
        }
        OidcProviderQueryService::find(key)
            .await?
            .ok_or(OidcProviderRecordError::NotFound)?;
        if let Some(refusal) = ActionCheck::first_refusal([
            self.delete_any_check().await,
            OidcProviderDeletionService::can_delete(key).await?,
        ])
        .refusal
        {
            return Err(OidcProviderRecordError::of_refusal(refusal));
        }
        OidcProviderDeletionService::delete(self.actor, key).await?;
        Ok(())
    }
}
