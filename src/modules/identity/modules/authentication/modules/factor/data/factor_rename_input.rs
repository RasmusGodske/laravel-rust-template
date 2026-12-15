/// A new name for a factor.
#[laravel::input]
#[validate(anyone)]
pub struct FactorRenameInput {
    #[validate(required, max_length(60))]
    pub name: String,
}
