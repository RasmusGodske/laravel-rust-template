use laravel::model::update;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcProviderFields, OidcRefusalReason,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcProviderChanged;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcProvider;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::OidcProviderQueryService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a provider row is changed (its key never is), and where the saved secrets are written again under a new key.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderUpdateService;

impl OidcProviderUpdateService {
    /// May this provider be changed so (with this issuer) it is, or is not, active? Not one the deployment sets, not to an issuer that is no web address, and not
    /// switched off while it is the only way people can sign in.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn can_change(
        key: &str,
        issuer: &str,
        active: bool,
    ) -> laravel::Result<ActionCheck> {
        let refusal = if OidcProviderQueryService::is_set_by_deployment(key) {
            Some(OidcRefusalReason::ProviderSetByDeployment)
        } else if OidcProviderFields::checked_issuer(issuer).is_err() {
            Some(OidcRefusalReason::InvalidIssuer)
        } else if !active && OidcProviderQueryService::is_the_last_way_in(key).await? {
            Some(OidcRefusalReason::LastWayIn)
        } else {
            None
        };
        Ok(refusal.map_or_else(ActionCheck::allowed, ActionCheck::refused))
    }

    /// Changes what a page may change. A secret given as `None` is left as it is.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn change(
        actor: &Actor,
        mut row: OidcProvider,
        fields: OidcProviderFields,
    ) -> laravel::Result<()> {
        laravel::db::transaction(async |_| {
            let key = row.key.clone();
            if let Some(refusal) = Self::can_change(&key, &fields.issuer, fields.active).await?.refusal {
                return Err(laravel::Error::msg(refusal.message));
            }
            let OidcProviderFields {
                label,
                issuer,
                client_id,
                client_secret,
                groups_claim,
                admin_group,
                active,
            } = fields;
            match client_secret {
                Some(secret) => {
                    update!(row {
                        label,
                        issuer,
                        client_id,
                        client_secret_encrypted: secret,
                        groups_claim,
                        admin_group,
                        active
                    })
                    .await?;
                }
                None => {
                    update!(row {
                        label,
                        issuer,
                        client_id,
                        groups_claim,
                        admin_group,
                        active
                    })
                    .await?;
                }
            }
            ActivityCreationService::record(actor, &OidcProviderChanged { key }).await?;
            Ok::<_, laravel::Error>(())
        })
        .await
    }

    /// Writes the saved secrets again, which encrypts them with the current key. Resumes after `after`; answers where to resume, or nothing at the end.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn reencrypt_from(
        after: Option<String>,
        limit: usize,
    ) -> laravel::Result<Option<String>> {
        let after = after.and_then(|position| position.parse::<laravel::str::Uuid>().ok());
        let query = OidcProvider::query();
        let query = match after {
            Some(after) => query.filter(OidcProvider::id.gt(after)),
            None => query,
        };
        let page = query.order_by(OidcProvider::id.asc()).limit(limit as u64).get().await?;
        let last = page.last().map(|row| row.id);
        let full = page.len() == limit;
        for mut row in page {
            if row.client_secret_encrypted.uses_previous_key() {
                let plain = row.client_secret_encrypted.to_string();
                update!(row {
                    client_secret_encrypted: plain
                })
                .await?;
            }
        }
        Ok(if full { last.map(|id| id.to_string()) } else { None })
    }
}
