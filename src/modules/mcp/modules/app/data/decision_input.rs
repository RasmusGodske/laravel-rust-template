use laravel::str::Uuid;

#[laravel::input]
#[validate(anyone)]
pub struct DecisionInput {
    pub client_id: Uuid,
    pub redirect_uri: String,
    pub code_challenge: String,
    pub state: Option<String>,
    pub approve: bool,
}
