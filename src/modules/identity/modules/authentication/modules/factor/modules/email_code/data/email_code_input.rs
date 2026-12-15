/// The code a person typed.
#[laravel::input]
#[validate(anyone)]
pub struct EmailCodeInput {
    #[validate(required, max_length(12))]
    pub code: String,
}
