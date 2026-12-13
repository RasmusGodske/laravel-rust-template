/// What an admin enters to create a user (an invitation: the person then signs in by a method that is switched on).
#[laravel::input]
#[validate(anyone)]
pub struct UserNewInput {
    #[validate(required, max_length(120))]
    pub name: String,
    #[transform(lowercase)]
    #[validate(required, email, max_length(190))]
    pub email: String,
    /// Whether the new user is made an admin. Only an admin (or the system, for the first admin) can grant it.
    #[serde(default)]
    pub make_admin: bool,
}
