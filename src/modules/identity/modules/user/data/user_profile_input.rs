use crate::modules::identity::modules::user::models::User;

/// What a user may change about themselves.
#[laravel::input(fills = User)]
#[validate(anyone)]
pub struct UserProfileInput {
    #[validate(required, max_length(120))]
    pub name: String,
}
