use sha2::{Digest, Sha256};

use crate::modules::identity::modules::authentication::models::LinkToken;

/// Every read of link tokens. A link's secret is stored only as a hash.
pub(in crate::modules::identity::modules::authentication) struct LinkTokenQueryService;

impl LinkTokenQueryService {
    pub(in crate::modules::identity::modules::authentication) fn hash(secret: &str) -> String {
        hex::encode(Sha256::digest(secret.as_bytes()))
    }

    pub(in crate::modules::identity::modules::authentication) async fn by_secret(
        secret: &str,
    ) -> laravel::Result<Option<LinkToken>> {
        LinkToken::first_where(LinkToken::token_hash.eq(Self::hash(secret))).await
    }
}
