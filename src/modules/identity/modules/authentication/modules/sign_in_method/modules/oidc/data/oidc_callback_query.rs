/// What a provider puts in the address it sends the visitor back to: a code and the state it was given, or nothing when the person refused there.
#[laravel::query]
pub struct OidcCallbackQuery {
    pub code: Option<String>,
    pub state: Option<String>,
}
