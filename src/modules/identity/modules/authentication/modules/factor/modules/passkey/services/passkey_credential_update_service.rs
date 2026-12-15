use laravel::model::update;

use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::models::PasskeyCredential;

/// Every change to a credential: its counter moving on.
pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) struct PasskeyCredentialUpdateService;

impl PasskeyCredentialUpdateService {
    pub(in crate::modules::identity::modules::authentication::modules::factor::modules::passkey) async fn advance(
        mut credential: PasskeyCredential,
        sign_count: i64,
    ) -> laravel::Result<()> {
        update!(credential { sign_count }).await?;
        Ok(())
    }
}
