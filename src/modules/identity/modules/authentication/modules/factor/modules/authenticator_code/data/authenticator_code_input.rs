/// The six digits the app shows.
#[laravel::input]
#[validate(authenticated)]
pub struct AuthenticatorCodeInput {
    #[validate(required, max_length(12))]
    pub code: String,
}
