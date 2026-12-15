/// Which kind the person is using, and what they typed.
#[laravel::input]
#[validate(anyone)]
pub struct SecondFactorInput {
    #[validate(required, max_length(32))]
    pub kind: String,
    #[validate(max_length(80))]
    pub code: Option<String>,
}

/// What the page's address may carry: the secret of a second-factor link.
#[derive(serde::Deserialize)]
pub struct SecondFactorLinkQuery {
    pub link: Option<String>,
}
