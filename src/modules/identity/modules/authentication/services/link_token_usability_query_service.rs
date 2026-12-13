use super::LinkTokenQueryService;
use crate::modules::identity::modules::authentication::data::LinkPurpose;

/// Whether a link could still be used.
pub struct LinkTokenUsabilityQueryService;

impl LinkTokenUsabilityQueryService {
    /// Whether a link could still be used, without using it (for the page that asks to confirm).
    pub async fn is_usable(secret: &str, purpose: LinkPurpose) -> laravel::Result<bool> {
        Ok(LinkTokenQueryService::by_secret(secret).await?.is_some_and(|token| {
            token.purpose == purpose.as_str() && token.used_at.is_none() && token.expires_at > laravel::now().into()
        }))
    }
}
