use laravel::model::create;
use laravel::str::Uuid;
use laravel::time::{Timestamp, ToSpan};

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::api_token::data::ApiTokenSecret;
use crate::modules::identity::modules::api_token::events::ApiTokenCreated;
use crate::modules::identity::modules::api_token::models::ApiToken;

/// The one place a token is made. It takes the actor only to record who did it.
pub(in crate::modules::identity::modules::api_token) struct ApiTokenCreationService;

impl ApiTokenCreationService {
    /// Makes a token for a user or a service account and returns it with its secret, which is never readable again.
    pub(in crate::modules::identity::modules::api_token) async fn create(
        actor: &Actor,
        user_id: Option<Uuid>,
        service_account_id: Option<Uuid>,
        name: &str,
        expires_in_days: i64,
    ) -> laravel::Result<(ApiToken, String)> {
        let secret = ApiTokenSecret::generate();
        let token_hash = ApiTokenSecret::hash_of(&secret);
        let expires_at: Timestamp = (laravel::now() + expires_in_days.days()).into();
        let token = laravel::db::transaction(async |_| {
            let token = create!(ApiToken {
                user_id,
                service_account_id,
                name,
                token_hash,
                expires_at,
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &ApiTokenCreated {
                    id: token.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(token)
        })
        .await?;
        Ok((token, secret))
    }
}
