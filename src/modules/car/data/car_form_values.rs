use serde::Serialize;
use ts_rs::TS;

use super::CarRow;

/// What the form shows in its fields, as text.
#[derive(Clone, Debug, Default, Serialize, TS)]
pub struct CarFormValues {
    pub name: String,
    pub make: String,
    pub model_year: String,
}

impl CarFormValues {
    pub(in crate::modules::car) fn from_row(car: &CarRow) -> Self {
        Self {
            name: car.name.clone(),
            make: car.make.clone(),
            model_year: car.model_year.to_string(),
        }
    }
}
