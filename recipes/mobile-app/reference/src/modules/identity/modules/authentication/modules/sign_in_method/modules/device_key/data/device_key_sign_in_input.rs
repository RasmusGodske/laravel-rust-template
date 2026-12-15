/// The key a phone read from its secure storage.
#[laravel::input]
#[validate(anyone)]
pub struct DeviceKeySignInInput {
    #[validate(required, max_length(200))]
    pub key: String,
}
