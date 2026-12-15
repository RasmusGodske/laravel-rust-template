use serde::Deserialize;

/// Which ceremony the browser asks options for.
#[derive(Deserialize)]
pub struct SecondFactorPasskeyOptionsInput {
    pub purpose: String,
}
