use crate::modules::app_setting::{AppSettingError, AppSettingUpdateOnBehalfService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcGoStraightInput, OidcProviderFields, OidcProviderInput, OidcProviderRecordError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationService, OidcGoStraightDeclarationService, OidcProviderQueryService, OidcProviderUpdateService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Changing providers for an actor.
pub struct OidcProviderUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> OidcProviderUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// May this actor change providers at all?
    pub async fn update_any_check(&self) -> ActionCheck {
        OidcAuthorizationService::may_update_any_oidc_provider(self.actor).await
    }

    /// Changes an added provider: its label, address, client, groups claim and admin group (its key never). A provider the deployment sets cannot be changed.
    pub async fn update(&self, key: &str, input: OidcProviderInput) -> Result<(), OidcProviderRecordError> {
        if let Some(refusal) = self.update_any_check().await.refusal {
            return Err(OidcProviderRecordError::Refused(refusal));
        }
        let provider = OidcProviderQueryService::find(key)
            .await?
            .ok_or(OidcProviderRecordError::NotFound)?;
        if let Some(refusal) = ActionCheck::first_refusal([
            self.update_any_check().await,
            OidcProviderUpdateService::can_change(key, &input.issuer, input.active.unwrap_or(provider.active)).await?,
        ])
        .refusal
        {
            return Err(OidcProviderRecordError::of_refusal(refusal));
        }
        let row = OidcProviderQueryService::find_row(key)
            .await?
            .ok_or(OidcProviderRecordError::NotFound)?;
        let issuer =
            OidcProviderFields::checked_issuer(&input.issuer).map_err(|text_key| OidcProviderRecordError::Invalid {
                field: "issuer",
                message: TranslationQueryService::text_now(text_key, &[]),
            })?;
        let secret = input
            .client_secret
            .clone()
            .map(|secret| secret.trim().to_owned())
            .filter(|secret| !secret.is_empty());
        // The stored secret is sent to the issuer's own origin. A new origin with no secret typed would send the stored one somewhere it was never
        // entered for, so the secret is asked for again.
        if secret.is_none() && OidcProviderFields::origin_of(&issuer) != OidcProviderFields::origin_of(&row.issuer) {
            return Err(OidcProviderRecordError::Invalid {
                field: "client_secret",
                message: TranslationQueryService::text_now(
                    "identity-authentication-sign-in-method-oidc-provider-secret-needed-for-new-issuer",
                    &[],
                ),
            });
        }
        OidcProviderUpdateService::change(
            self.actor,
            row,
            OidcProviderFields {
                label: input.label.trim().to_owned(),
                issuer,
                client_id: input.client_id.trim().to_owned(),
                client_secret: secret,
                groups_claim: OidcProviderFields::groups_claim_of(input.groups_claim.as_deref()),
                admin_group: input.admin_group.clone().unwrap_or_default().trim().to_owned(),
                active: input.active.unwrap_or(provider.active),
            },
        )
        .await?;
        Ok(())
    }

    /// Saves whether the sign-in page goes straight to the provider (the settings' module keeps the rule, and what the deployment sets is never written).
    pub async fn save_go_straight(&self, input: OidcGoStraightInput) -> Result<(), OidcProviderRecordError> {
        if let Some(refusal) = self.update_any_check().await.refusal {
            return Err(OidcProviderRecordError::Refused(refusal));
        }
        match AppSettingUpdateOnBehalfService::new(self.actor)
            .save_many(vec![(OidcGoStraightDeclarationService::NAME, input.go_straight)])
            .await
        {
            Ok(()) => Ok(()),
            Err(AppSettingError::Invalid { text_key, .. }) => Err(OidcProviderRecordError::Invalid {
                field: "go_straight",
                message: TranslationQueryService::text_now(text_key, &[]),
            }),
            Err(other) => Err(other.into()),
        }
    }
}
