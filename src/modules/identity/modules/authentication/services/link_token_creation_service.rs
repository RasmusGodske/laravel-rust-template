use laravel::model::create;
use laravel::str::{self, Uuid};
use laravel::time::{Timestamp, ToSpan};

use super::LinkTokenQueryService;
use crate::modules::identity::modules::authentication::config::AuthenticationConfig;
use crate::modules::identity::modules::authentication::data::LinkPurpose;
use crate::modules::identity::modules::authentication::models::LinkToken;

/// The one place a link is made.
pub struct LinkTokenCreationService;

impl LinkTokenCreationService {
    /// Makes a link secret for a user. It lives `AUTH_LINK_MINUTES` and works once.
    pub async fn issue(user_id: Uuid, purpose: LinkPurpose) -> laravel::Result<String> {
        let secret = str::random(48);
        let minutes = laravel::config().section::<AuthenticationConfig>().link_minutes;
        let expires_at: Timestamp = (laravel::now() + minutes.minutes()).into();
        let token_hash = LinkTokenQueryService::hash(&secret);
        let purpose = purpose.as_str();
        create!(LinkToken {
            user_id,
            purpose,
            token_hash,
            expires_at,
        })
        .await?;
        Ok(secret)
    }
}
