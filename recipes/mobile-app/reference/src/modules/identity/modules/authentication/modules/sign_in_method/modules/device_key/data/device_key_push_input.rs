/// The push token a phone registers, or none to stop receiving pushes.
#[laravel::input]
#[validate(anyone)]
pub struct DeviceKeyPushInput {
    #[validate(max_length(4096))]
    pub token: Option<String>,
}
