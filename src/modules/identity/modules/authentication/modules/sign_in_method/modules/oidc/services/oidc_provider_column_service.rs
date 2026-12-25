use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcProviderQueryService, OidcProviderUpdateService,
};
use crate::modules::support::modules::runtime::modules::protected_data::{ProtectedColumn, ProtectedColumnFuture};

/// The providers' client secrets as a column that can be moved to a new key. It registers itself, so `protected_data` knows nothing of providers.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderColumnService;

impl OidcProviderColumnService {
    fn count_on_previous_key() -> ProtectedColumnFuture<u64> {
        Box::pin(OidcProviderQueryService::count_on_previous_key())
    }

    fn reencrypt_from(after: Option<String>, limit: usize) -> ProtectedColumnFuture<Option<String>> {
        Box::pin(OidcProviderUpdateService::reencrypt_from(after, limit))
    }
}

inventory::submit! {
    ProtectedColumn {
        name: "oidc_providers.client_secret_encrypted",
        count_on_previous_key: OidcProviderColumnService::count_on_previous_key,
        reencrypt_from: OidcProviderColumnService::reencrypt_from,
    }
}
