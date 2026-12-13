use serde::Serialize;
use ts_rs::TS;

use crate::modules::car::models::Car;

/// One car, as plain data.
#[derive(Clone, Debug, Serialize, TS)]
pub struct CarRow {
    pub id: String,
    pub name: String,
    pub make: String,
    pub model_year: i32,
}

impl CarRow {
    pub(in crate::modules::car) fn from_model(car: &Car) -> Self {
        Self {
            id: car.id.to_string(),
            name: car.name.clone(),
            make: car.make.clone(),
            model_year: car.model_year,
        }
    }
}
