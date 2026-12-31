use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcProviderRemoved;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcProvider;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcProviderQueryService, OidcRefreshTokenDeletionService,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place a provider row is removed. The links of people to it stay (they hang on the key): adding a provider with that key brings them back.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderDeletionService;

impl OidcProviderDeletionService {
    /// May this provider be removed? Not one the deployment sets, and not while it is the only way people can sign in.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn can_delete(
        key: &str,
    ) -> laravel::Result<ActionCheck> {
        Ok(if OidcProviderQueryService::is_set_by_deployment(key) {
            ActionCheck::refused(OidcRefusalReason::ProviderSetByDeployment)
        } else if OidcProviderQueryService::is_the_last_way_in(key).await? {
            ActionCheck::refused(OidcRefusalReason::LastWayIn)
        } else {
            ActionCheck::allowed()
        })
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn delete(
        actor: &Actor,
        key: &str,
    ) -> laravel::Result<()> {
        if let Some(refusal) = Self::can_delete(key).await?.refusal {
            return Err(laravel::Error::msg(refusal.message));
        }
        laravel::db::transaction(async |_| {
            OidcProvider::query()
                .filter(OidcProvider::key.eq(key.to_owned()))
                .delete()
                .await?;
            // What the provider gave to ask about people goes with it: nothing is left to be sent to another provider that is later given the same key.
            OidcRefreshTokenDeletionService::forget_of_provider(key).await?;
            ActivityCreationService::record(actor, &OidcProviderRemoved { key: key.to_owned() }).await?;
            Ok::<_, laravel::Error>(())
        })
        .await
    }
}
