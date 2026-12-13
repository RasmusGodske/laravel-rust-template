use laravel::model::update;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::events::ApiTokenRevoked;
use crate::modules::identity::modules::api_token::models::ApiToken;

/// The one place a token goes out: it is revoked, and the row stays. It takes the actor only to record who did it.
pub(in crate::modules::identity::modules::api_token) struct ApiTokenDeletionService;

impl ApiTokenDeletionService {
    pub(in crate::modules::identity::modules::api_token) async fn revoke(
        actor: &Actor,
        mut token: ApiToken,
    ) -> laravel::Result<ApiToken> {
        if token.revoked_at.is_none() {
            laravel::db::transaction(async |_| {
                update!(token {
                    revoked_at: laravel::now()
                })
                .await?;
                ActivityCreationService::record(
                    actor,
                    &ApiTokenRevoked {
                        id: token.id.to_string(),
                    },
                )
                .await?;
                Ok::<_, laravel::Error>(())
            })
            .await?;
        }
        Ok(token)
    }
}
