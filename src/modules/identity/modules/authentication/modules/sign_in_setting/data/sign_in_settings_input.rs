/// What the overview sends when an administrator saves: each setting the page offered. A setting the deployment sets is not offered, and is not written
/// even if it is sent. A setting left out is left as it is.
#[laravel::input]
#[validate(anyone)]
pub struct SignInSettingsInput {
    /// The methods switched on, separated by commas.
    #[validate(max_length(100))]
    pub methods: Option<String>,
    #[validate(max_length(20))]
    pub sign_up: Option<String>,
}
