/// What the providers' page sends for the one setting that is not about a provider: whether the sign-in page goes straight to the provider.
#[laravel::input]
#[validate(anyone)]
pub struct OidcGoStraightInput {
    #[validate(required, one_of("true", "false"))]
    pub go_straight: String,
}
