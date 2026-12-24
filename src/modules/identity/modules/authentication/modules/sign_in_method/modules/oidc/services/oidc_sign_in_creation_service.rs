use laravel::model::create;
use laravel::str::Uuid;

use super::OidcSignInQueryService;
use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::events::OidcSignInLinked;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::models::OidcSignIn;

/// The one place an OIDC link is made, with its activity entry (about the provider, the person's id only) in the same transaction.
pub struct OidcSignInCreationService;

impl OidcSignInCreationService {
    /// Links a provider's user id to a user. A provider id can belong to one user only.
    pub async fn link(actor: &Actor, user_id: Uuid, provider: &str, subject: &str) -> laravel::Result<bool> {
        if OidcSignInQueryService::find(provider, subject).await?.is_some() {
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
