/// What a phone sends to get a key: a name for itself, its platform and, when it already has a record, that record's id (the key is then
/// replaced, not a second phone made).
#[laravel::input]
#[validate(anyone)]
pub struct DeviceKeyIssueInput {
    #[validate(required, max_length(80))]
    pub label: String,
    #[validate(required, one_of("android", "ios"))]
    pub platform: String,
    pub device_id: Option<laravel::str::Uuid>,
}
