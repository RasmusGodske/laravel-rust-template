use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::services::{
    AuthenticatorSecretQueryService, AuthenticatorSecretUpdateService,
};
use crate::modules::support::modules::runtime::modules::protected_data::{ProtectedColumn, ProtectedColumnFuture};

fn count_on_previous_key() -> ProtectedColumnFuture<u64> {
    Box::pin(AuthenticatorSecretQueryService::count_on_previous_key())
}

fn reencrypt_from(after: Option<String>, limit: usize) -> ProtectedColumnFuture<Option<String>> {
    Box::pin(AuthenticatorSecretUpdateService::reencrypt_from(after, limit))
}

inventory::submit! {
    ProtectedColumn { name: "authenticator_secrets.secret_encrypted", count_on_previous_key, reencrypt_from }
}
