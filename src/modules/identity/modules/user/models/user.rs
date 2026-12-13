use laravel::model::model;
use laravel::str::Uuid;
use laravel::time::Timestamp;

#[model]
pub struct User {
    pub id: Uuid,
    pub name: String,
    pub email: String,
    pub is_admin: bool,
    pub disabled_at: Option<Timestamp>,
    pub erased_at: Option<Timestamp>,
    pub created_at: Timestamp,
    pub updated_at: Timestamp,
}

impl User {
    /// The user as one row of a list.
    pub(in crate::modules::identity::modules::user) fn row(
        &self,
    ) -> crate::modules::identity::modules::user::data::UserRow {
        crate::modules::identity::modules::user::data::UserRow {
            id: self.id.to_string(),
            name: self.name.clone(),
            email: self.email.clone(),
            is_admin: self.is_admin,
            disabled: self.disabled_at.is_some(),
            erased: self.erased_at.is_some(),
        }
    }
}
