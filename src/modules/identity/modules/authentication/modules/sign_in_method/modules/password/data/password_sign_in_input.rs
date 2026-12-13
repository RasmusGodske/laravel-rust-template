#[laravel::input]
#[validate(anyone)]
pub struct PasswordSignInInput {
    #[transform(lowercase)]
    #[validate(required, max_length(190))]
    pub email: String,
    #[validate(required, max_length(200))]
    pub password: String,
}
