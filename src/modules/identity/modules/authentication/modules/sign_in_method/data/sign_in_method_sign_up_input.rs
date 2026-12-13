#[laravel::input]
#[validate(anyone)]
pub struct SignInMethodSignUpInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(190))]
    pub email: String,
    #[validate(min_length(10), max_length(200))]
    pub password: Option<String>,
}
