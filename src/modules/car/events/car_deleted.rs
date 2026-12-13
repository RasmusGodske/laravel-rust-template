use super::{CAR_SUBJECT, CarDeletedPayload};
use crate::modules::activity::{ActivityEvent, SubjectRef};

pub(in crate::modules::car) struct CarDeleted {
    pub car_id: String,
}

impl ActivityEvent for CarDeleted {
    const KEY: &'static str = "car.deleted";
    type Payload = CarDeletedPayload;

    fn subject(&self) -> SubjectRef {
        SubjectRef::new(CAR_SUBJECT, &self.car_id)
    }

    fn payload(&self) -> Self::Payload {
        CarDeletedPayload {
            car_id: self.car_id.clone(),
        }
    }

    fn description(&self) -> String {
        "A car was removed".to_owned()
    }
}
