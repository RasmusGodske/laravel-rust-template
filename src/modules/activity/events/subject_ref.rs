/// An entity an event is about: a type key its module declares, and an id.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SubjectRef {
    pub type_key: &'static str,
    pub id: String,
}

impl SubjectRef {
    pub fn new(type_key: &'static str, id: impl ToString) -> Self {
        Self {
            type_key,
            id: id.to_string(),
        }
    }
}
