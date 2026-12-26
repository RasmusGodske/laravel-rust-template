#[laravel::input]
#[validate(anyone)]
pub struct AuthenticationTokenInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[validate(min_value(1), max_value(365))]
    pub expires_in_days: i64,
}

impl AuthenticationTokenInput {
    /// The limits written in the attributes above, for the page to check against the same numbers (a test ties the two).
    pub const NAME_MAX_LENGTH: usize = 120;
    pub const EXPIRES_IN_DAYS_MAX: i64 = 365;
}
