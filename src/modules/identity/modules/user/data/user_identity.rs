use laravel::str::Uuid;

/// Who someone is, as far as signing in is concerned.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct UserIdentity {
    pub id: Uuid,
    pub disabled: bool,
    pub is_admin: bool,
    pub name: String,
    /// For sending the person a message about their own sign-in; never logged.
    pub email: String,
}

impl UserIdentity {
    pub(in crate::modules::identity::modules::user) fn from_model(
        user: &crate::modules::identity::modules::user::models::User,
    ) -> Self {
        Self {
            id: user.id,
            disabled: user.disabled_at.is_some(),
            is_admin: user.is_admin,
            name: user.name.clone(),
            email: user.email.clone(),
        }
    }
}
