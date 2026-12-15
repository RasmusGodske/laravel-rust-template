/// Which kind the person proves, and what they typed or the secret of a link.
#[laravel::input]
#[validate(authenticated)]
pub struct FactorVerifyInput {
    #[validate(required, max_length(32))]
    pub kind: String,
    #[validate(max_length(80))]
    pub code: Option<String>,
}
