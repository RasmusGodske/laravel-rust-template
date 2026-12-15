/// An admin's reset: one factor, or all of the person's when none is named.
#[laravel::input]
#[validate(anyone)]
pub struct FactorResetInput {
    #[validate(max_length(40))]
    pub factor_id: Option<String>,
}
