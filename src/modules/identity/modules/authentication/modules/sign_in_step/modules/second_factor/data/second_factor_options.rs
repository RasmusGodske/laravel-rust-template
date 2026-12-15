use crate::modules::identity::modules::authentication::modules::factor::{FactorKind, FactorRow};

/// What a person in the middle of a sign-in can do about the second factor.
#[derive(Clone, Debug)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor) struct SecondFactorOptions
{
    /// The factors they have set up of another kind than the method they signed in with.
    pub usable: Vec<FactorRow>,
    /// The kinds they may set up now: only when they have nothing usable.
    pub setup_kinds: Vec<FactorKind>,
}
