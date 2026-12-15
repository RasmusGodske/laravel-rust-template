use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::models::PasskeyCredential;

/// Every read of credentials. It does not care who asks.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyCredentialQueryService;

impl PasskeyCredentialQueryService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn find_by_credential_id(
        credential_id: &str,
    ) -> laravel::Result<Option<PasskeyCredential>> {
        PasskeyCredential::query()
            .filter(PasskeyCredential::credential_id.eq(credential_id))
            .first()
            .await
    }

    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn of_factors(
        factor_ids: &[Uuid],
    ) -> laravel::Result<Vec<PasskeyCredential>> {
        let mut found = Vec::new();
        for id in factor_ids {
            found.extend(
                PasskeyCredential::query()
                    .filter(PasskeyCredential::factor_id.eq(*id))
                    .get()
                    .await?,
            );
        }
        Ok(found)
    }
}
