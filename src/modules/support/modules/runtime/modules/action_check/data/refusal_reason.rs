/// What a domain's reason enum implements: a stable key (`car.archived`) and a message a person can read.
pub trait RefusalReason {
    fn key(&self) -> &'static str;
    fn message(&self) -> String;
}
