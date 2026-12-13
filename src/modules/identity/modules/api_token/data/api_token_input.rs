use serde::Deserialize;

/// What a person enters to make a token. `service_account_id` makes it a service account's token (admins only).
#[derive(Debug, Deserialize)]
pub struct ApiTokenInput {
    pub name: String,
    pub expires_in_days: i64,
    pub service_account_id: Option<laravel::str::Uuid>,
}
