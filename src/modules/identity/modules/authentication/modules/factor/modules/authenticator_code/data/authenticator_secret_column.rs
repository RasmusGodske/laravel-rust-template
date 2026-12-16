use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::services::{
    AuthenticatorSecretQueryService, AuthenticatorSecretUpdateService,
};
use crate::modules::support::modules::runtime::modules::protected_data::{ProtectedColumn, ProtectedColumnFuture};

/// The authenticator secret as a column that can be moved to a new key: how many values use a previous key, and how to re-encrypt a
/// batch. It registers itself, so `protected_data` knows nothing of authenticator codes.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code) struct AuthenticatorSecretColumn;

impl AuthenticatorSecretColumn {
    fn count_on_previous_key() -> ProtectedColumnFuture<u64> {
        Box::pin(AuthenticatorSecretQueryService::count_on_previous_key())
    }

    fn reencrypt_from(after: Option<String>, limit: usize) -> ProtectedColumnFuture<Option<String>> {
        Box::pin(AuthenticatorSecretUpdateService::reencrypt_from(after, limit))
    }
}

inventory::submit! {
    ProtectedColumn {
        name: "authenticator_secrets.secret_encrypted",
        count_on_previous_key: AuthenticatorSecretColumn::count_on_previous_key,
        reencrypt_from: AuthenticatorSecretColumn::reencrypt_from,
    }
}
