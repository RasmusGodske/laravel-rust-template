use laravel::model::create;
use laravel::str::Uuid;

use super::OidcSignInQueryService;
use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcSignInLinked;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcSignIn;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// The one place an OIDC link is made, with its activity entry (about the provider, the person's id only) in the same transaction.
pub struct OidcSignInCreationService;

impl OidcSignInCreationService {
    /// May the provider's id for a person be connected to this user? Not when it is connected to another user already: it is never moved. Whether anyone is
    /// involved does not change that.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn can_connect(
        user_id: Uuid,
        provider: &str,
        subject: &str,
    ) -> laravel::Result<ActionCheck> {
        Ok(match OidcSignInQueryService::find(provider, subject).await? {
            Some(existing) if existing.user_id != user_id => ActionCheck::refused(OidcRefusalReason::AccountTaken),
            _ => ActionCheck::allowed(),
        })
    }

    /// Links a provider's user id to a user. A provider id can belong to one user only.
    pub async fn link(actor: &Actor, user_id: Uuid, provider: &str, subject: &str) -> laravel::Result<bool> {
        // The rule about the thing itself runs first, whoever calls: an id connected to another user is never moved.
        if Self::can_connect(user_id, provider, subject).await?.refusal.is_some()
            || OidcSignInQueryService::find(provider, subject).await?.is_some()
        {
            return Ok(false);
        }
        laravel::db::transaction(async |_| {
            create!(OidcSignIn {
                user_id,
                provider,
                subject,
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &OidcSignInLinked {
                    provider: provider.to_owned(),
                    user_id: user_id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(())
        })
        .await?;
        Ok(true)
    }
}
