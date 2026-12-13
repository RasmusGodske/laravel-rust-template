use laravel::model::create;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::models::SignInLogEntry;

/// The one place a sign-in log entry is written.
pub(in crate::modules::identity::modules::authentication) struct SignInLogCreationService;

impl SignInLogCreationService {
    pub(in crate::modules::identity::modules::authentication) async fn record(
        user_id: Option<Uuid>,
        method: &str,
        outcome: &str,
        ip: Option<String>,
        user_agent: Option<String>,
    ) -> laravel::Result<()> {
        create!(SignInLogEntry {
            user_id,
            method,
            outcome,
            ip_address: ip,
            user_agent,
        })
        .await?;
        Ok(())
    }
}
