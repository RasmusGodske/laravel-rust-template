#[laravel::input]
#[validate(anyone)]
pub struct OidcFakeChoice {
    #[transform(lowercase)]
    #[validate(required, max_length(190))]
    pub email: String,
}
