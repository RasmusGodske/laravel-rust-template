use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::services::AuthenticatorSecretProtectionService;
use crate::modules::support::modules::runtime::modules::protected_data::{ProtectedColumn, ProtectedColumnFuture};

fn on_previous_key() -> ProtectedColumnFuture<u64> {
    Box::pin(AuthenticatorSecretProtectionService::on_previous_key())
}

fn reencrypt_from(after: Option<String>, limit: usize) -> ProtectedColumnFuture<Option<String>> {
    Box::pin(AuthenticatorSecretProtectionService::reencrypt_from(after, limit))
}

inventory::submit! {
    ProtectedColumn { name: "authenticator_secrets.secret_encrypted", on_previous_key, reencrypt_from }
}
