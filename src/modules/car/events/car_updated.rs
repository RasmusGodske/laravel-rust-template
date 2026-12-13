use super::{CAR_SUBJECT, CarUpdatedPayload};
use crate::modules::activity::{ActivityEvent, SubjectRef};

pub(in crate::modules::car) struct CarUpdated {
    pub car_id: String,
    pub changed: Vec<String>,
}

impl ActivityEvent for CarUpdated {
    const KEY: &'static str = "car.updated";
    type Payload = CarUpdatedPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(CAR_SUBJECT, &self.car_id)
    }

    fn payload(&self) -> Self::Payload {
        CarUpdatedPayload {
            car_id: self.car_id.clone(),
            changed: self.changed.clone(),
        }
    }

    fn description(&self) -> String {
        "A car was changed".to_owned()
    }
}
