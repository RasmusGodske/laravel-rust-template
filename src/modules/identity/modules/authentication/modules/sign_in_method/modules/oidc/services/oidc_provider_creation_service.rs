use laravel::model::create;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderConfig, OidcProviderFields, OidcRefusalReason,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcProviderCreated;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcProvider;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcProviderQueryService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a provider row is made, with its activity entry in the same transaction.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderCreationService;

impl OidcProviderCreationService {
    /// May a provider be added with this key, issuer, secret and email domains? The key is valid and not taken (the deployment's included: people's links hang on it), the
    /// issuer is a web address, no domain is another provider's, and a secret is given.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn can_create(
        key: &str,
        issuer: &str,
        secret: &str,
        domains: &[String],
    ) -> laravel::Result<ActionCheck> {
        let refusal = if !OidcProviderConfig::is_valid_key(key) {
            Some(OidcRefusalReason::InvalidKey)
        } else if OidcProviderQueryService::all()
            .await?
            .iter()
            .any(|provider| provider.key == key)
        {
            Some(OidcRefusalReason::KeyTaken)
        } else if OidcProviderFields::checked_issuer(issuer).is_err() {
            Some(OidcRefusalReason::InvalidIssuer)
        } else if OidcProviderQueryService::another_owner_of_any(key, domains)
            .await?
            .is_some()
        {
            Some(OidcRefusalReason::EmailDomainTaken)
        } else if secret.trim().is_empty() {
            Some(OidcRefusalReason::SecretNeeded)
        } else {
            None
        };
        Ok(refusal.map_or_else(ActionCheck::allowed, ActionCheck::refused))
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn create(
        actor: &Actor,
        key: String,
        fields: OidcProviderFields,
    ) -> laravel::Result<OidcProvider> {
        if let Some(refusal) = Self::can_create(
            &key,
            &fields.issuer,
            fields.client_secret.as_deref().unwrap_or_default(),
            &fields.email_domains,
        )
        .await?
        .refusal
        {
            return Err(laravel::Error::msg(refusal.message));
        }
        laravel::db::transaction(async |_| {
            let row = create!(OidcProvider {
                key: key.clone(),
                label: fields.label,
                issuer: fields.issuer,
                client_id: fields.client_id,
                client_secret_encrypted: fields.client_secret.unwrap_or_default(),
                groups_claim: fields.groups_claim,
                admin_group: fields.admin_group,
                email_domains: fields.email_domains.join(","),
                active: fields.active,
            })
            .await?;
            ActivityCreationService::record(actor, &OidcProviderCreated { key }).await?;
            Ok::<_, laravel::Error>(row)
        })
        .await
    }
}
