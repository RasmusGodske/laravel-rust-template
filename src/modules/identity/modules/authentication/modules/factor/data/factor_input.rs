/// Which kind the person proves, and what they typed or the secret of a link.
#[laravel::input]
#[validate(authenticated)]
pub struct FactorVerifyInput {
    #[validate(required, max_length(32))]
    pub kind: String,
    #[validate(max_length(80))]
    pub code: Option<String>,
}

/// A new name for a factor.
#[laravel::input]
#[validate(authenticated)]
pub struct FactorRenameInput {
    #[validate(required, max_length(60))]
    pub name: String,
}

/// An admin's reset: one factor, or all of the person's when none is named.
#[laravel::input]
#[validate(authenticated)]
pub struct FactorResetInput {
    #[validate(max_length(40))]
    pub factor_id: Option<String>,
}
