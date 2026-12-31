use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcRefreshTokenQueryService, OidcRefreshTokenUpdateService,
};
use crate::modules::support::modules::runtime::modules::protected_data::{ProtectedColumn, ProtectedColumnFuture};

/// The refresh tokens as a column that can be moved to a new key. It registers itself, so `protected_data` knows nothing of tokens.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcRefreshTokenColumnService;

impl OidcRefreshTokenColumnService {
    fn count_on_previous_key() -> ProtectedColumnFuture<u64> {
        Box::pin(OidcRefreshTokenQueryService::count_on_previous_key())
    }

    fn reencrypt_from(after: Option<String>, limit: usize) -> ProtectedColumnFuture<Option<String>> {
        Box::pin(OidcRefreshTokenUpdateService::reencrypt_from(after, limit))
    }
}

inventory::submit! {
    ProtectedColumn {
        name: "oidc_refresh_tokens.refresh_token_encrypted",
        count_on_previous_key: OidcRefreshTokenColumnService::count_on_previous_key,
        reencrypt_from: OidcRefreshTokenColumnService::reencrypt_from,
    }
}
