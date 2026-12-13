use laravel::str::Uuid;

/// Who someone is, as far as signing in is concerned.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct UserIdentity {
    pub id: Uuid,
    pub disabled: bool,
}

impl UserIdentity {
    pub(in crate::modules::identity::modules::user) fn from_model(
        user: &crate::modules::identity::modules::user::models::User,
    ) -> Self {
        Self {
            id: user.id,
            disabled: user.disabled_at.is_some(),
        }
    }
}
