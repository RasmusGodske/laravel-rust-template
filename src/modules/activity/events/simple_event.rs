/// Declares an event whose payload is just the id of its subject, with a fixed description.
///
/// `simple_event!(UserCreated, "user.created", "user", "A user was created");` makes a struct `UserCreated { id }`.
#[macro_export]
macro_rules! simple_event {
    ($name:ident, $key:literal, $subject:expr, $description:literal) => {
        pub struct $name {
            pub id: String,
        }

        impl $crate::modules::activity::ActivityEvent for $name {
            const KEY: &'static str = $key;
            type Payload = $crate::modules::activity::ActivityIdPayload;

            fn subject(&self) -> $crate::modules::activity::SubjectRef {
                $crate::modules::activity::SubjectRef::new($subject, &self.id)
            }

            fn payload(&self) -> Self::Payload {
                $crate::modules::activity::ActivityIdPayload { id: self.id.clone() }
            }

            fn description(&self) -> String {
                $description.to_owned()
            }
        }
    };
}
