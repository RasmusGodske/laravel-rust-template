use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderFields, OidcProviderInput, OidcProviderRecordError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationService, OidcProviderCreationService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Adding a provider for an actor.
pub struct OidcProviderCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> OidcProviderCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor add providers at all?
    pub async fn create_any_check(&self) -> ActionCheck {
        OidcAuthorizationService::may_create_any_oidc_provider(self.actor).await
    }

    /// Adds a provider. The key is the short name its links hang on: a valid one, not taken by another provider (the deployment's included). A secret is
    /// needed to add one.
    pub async fn create(&self, input: OidcProviderInput) -> Result<String, OidcProviderRecordError> {
        if let Some(refusal) = self.create_any_check().await.refusal {
            return Err(OidcProviderRecordError::Refused(refusal));
        }
        let key = input.key.clone().unwrap_or_default().trim().to_owned();
        let secret = input.client_secret.clone().unwrap_or_default().trim().to_owned();
        let email_domains =
            OidcProviderFields::checked_domains(input.email_domains.as_deref()).map_err(|text_key| {
                OidcProviderRecordError::Invalid {
                    field: "email_domains",
                    message: TranslationQueryService::text_now(text_key, &[]),
                }
            })?;
        if let Some(refusal) = ActionCheck::first_refusal([
            self.create_any_check().await,
            OidcProviderCreationService::can_create(&key, &input.issuer, &secret, &email_domains).await?,
        ])
        .refusal
        {
            return Err(OidcProviderRecordError::of_refusal(refusal));
        }
        let issuer = OidcProviderFields::checked_issuer(&input.issuer).unwrap_or_default();
        OidcProviderCreationService::create(
            self.actor,
            key.clone(),
            OidcProviderFields {
                label: input.label.trim().to_owned(),
                issuer,
                client_id: input.client_id.trim().to_owned(),
                client_secret: Some(secret),
                groups_claim: OidcProviderFields::groups_claim_of(input.groups_claim.as_deref()),
                admin_group: input.admin_group.clone().unwrap_or_default().trim().to_owned(),
                email_domains,
                active: input.active.unwrap_or(true),
            },
        )
        .await?;
        Ok(key)
    }
}
