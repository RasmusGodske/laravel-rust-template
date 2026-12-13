/// What an admin enters to make a token for a service account.
#[laravel::input]
#[validate(anyone)]
pub struct ApiTokenServiceAccountInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(min_value(1), max_value(365))]
    pub expires_in_days: i64,
}
