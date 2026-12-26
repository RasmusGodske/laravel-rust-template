/// A new name for a factor.
#[laravel::input]
#[validate(anyone)]
pub struct FactorRenameInput {
    #[validate(required, max_length(60))]
    pub name: String,
}

impl FactorRenameInput {
    /// The limit written in the attribute above, for the page to check against the same number (a test ties the two).
    pub const NAME_MAX_LENGTH: usize = 60;
}
