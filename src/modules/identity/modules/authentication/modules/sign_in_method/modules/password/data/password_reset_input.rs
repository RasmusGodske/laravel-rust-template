#[laravel::input]
#[validate(anyone)]
pub struct PasswordResetInput {
    #[validate(required, min_length(10), max_length(200))]
    pub password: String,
}
