use laravel::str;
use sha2::{Digest, Sha256};

/// A phone's key: made, shown, and stored only as its hash.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) struct DeviceKeySecret;

impl DeviceKeySecret {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn generate()
    -> String {
        format!("dk_{}", str::random(48))
    }

    /// What the database holds in place of the key.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::device_key) fn hash_of(
        key: &str,
    ) -> String {
        hex::encode(Sha256::digest(key.as_bytes()))
    }
}
