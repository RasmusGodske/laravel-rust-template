use laravel::model::create;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::models::UserSession;

/// The one place a session row is created.
pub(in crate::modules::identity::modules::authentication) struct UserSessionCreationService;

impl UserSessionCreationService {
    pub(in crate::modules::identity::modules::authentication) async fn start(
        user_id: Uuid,
        method: &str,
        proven: &str,
        factors_proven: i32,
        ip: Option<String>,
        user_agent: Option<String>,
    ) -> laravel::Result<UserSession> {
        create!(UserSession {
            user_id,
            method,
            proven,
            factors_proven,
            ip_address: ip,
            user_agent,
            last_seen_at: laravel::now(),
        })
        .await
    }
}
