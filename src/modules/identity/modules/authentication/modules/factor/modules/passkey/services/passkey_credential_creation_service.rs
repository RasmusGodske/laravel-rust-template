use laravel::model::create;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::models::PasskeyCredential;

/// The one place a credential is stored.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyCredentialCreationService;

impl PasskeyCredentialCreationService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn create(
        factor_id: Uuid,
        credential_id: &str,
        public_key: &str,
        sign_count: i64,
    ) -> laravel::Result<PasskeyCredential> {
        create!(PasskeyCredential {
            factor_id,
            credential_id,
            public_key,
            sign_count,
        })
        .await
    }
}
