/// What the user menu shows about the signed-in person.
#[derive(Clone, Debug)]
pub struct UserMenu {
    pub name: String,
    pub email: String,
    pub shows_admin: bool,
}
