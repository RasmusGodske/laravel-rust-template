use laravel::str::Uuid;

use super::{LinkTokenQueryService, LinkTokenUpdateService};
use crate::modules::identity::modules::authentication::data::LinkPurpose;

/// Using a link, once.
pub struct LinkTokenConsumeUpdateService;

impl LinkTokenConsumeUpdateService {
    /// Uses a link: the user it was made for, or nothing when it is unknown, expired, used or for another purpose.
    pub async fn consume(secret: &str, purpose: LinkPurpose) -> laravel::Result<Option<Uuid>> {
        let Some(token) = LinkTokenQueryService::by_secret(secret).await? else {
            return Ok(None);
        };
        if token.purpose != purpose.as_str() || token.used_at.is_some() || token.expires_at <= laravel::now().into() {
            return Ok(None);
        }
        let user_id = token.user_id;
        LinkTokenUpdateService::mark_used(token).await?;
        Ok(Some(user_id))
    }

    /// Like `consume`, but only when the link was made for this user: a link meant for someone else is left untouched.
    pub async fn consume_for(secret: &str, purpose: LinkPurpose, user_id: Uuid) -> laravel::Result<bool> {
        let Some(token) = LinkTokenQueryService::by_secret(secret).await? else {
            return Ok(false);
        };
        if token.user_id != user_id {
            return Ok(false);
        }
        Ok(Self::consume(secret, purpose).await?.is_some())
    }
}
