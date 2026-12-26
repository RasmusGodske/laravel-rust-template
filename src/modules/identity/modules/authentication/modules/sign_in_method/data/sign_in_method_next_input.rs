/// The address typed on the first step of the sign-in page.
#[laravel::input]
#[validate(anyone)]
pub struct SignInMethodNextInput {
    #[transform(lowercase)]
    #[validate(required, email, max_length(190))]
    pub email: String,
}
