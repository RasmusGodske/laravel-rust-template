#[laravel::input]
#[validate(anyone)]
pub struct MagicLinkRequestInput {
    #[transform(lowercase)]
    #[validate(required, max_length(190))]
    pub email: String,
}
