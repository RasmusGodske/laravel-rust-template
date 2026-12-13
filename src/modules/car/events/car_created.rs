use super::{CAR_SUBJECT, CarCreatedPayload};
use crate::modules::activity::{ActivityEvent, SubjectRef};

pub(in crate::modules::car) struct CarCreated {
    pub car_id: String,
}

impl ActivityEvent for CarCreated {
    const KEY: &'static str = "car.created";
    type Payload = CarCreatedPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(CAR_SUBJECT, &self.car_id)
    }

    fn payload(&self) -> Self::Payload {
        CarCreatedPayload {
            car_id: self.car_id.clone(),
        }
    }

    fn description(&self) -> String {
        "A car was created".to_owned()
    }
}
