/// Whether an admin makes a user an admin or takes it away.
#[laravel::input]
#[validate(anyone)]
pub struct UserAdminInput {
    pub make_admin: bool,
}
