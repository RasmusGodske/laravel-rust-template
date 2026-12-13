mod user_created;
mod user_disabled;
mod user_enabled;
mod user_erased;
mod user_lost_admin;
mod user_made_admin;
mod user_profile_updated;
mod user_subject;
mod user_visibility;

pub(in crate::modules::identity::modules::user) use user_created::UserCreated;
pub(in crate::modules::identity::modules::user) use user_disabled::UserDisabled;
pub(in crate::modules::identity::modules::user) use user_enabled::UserEnabled;
pub(in crate::modules::identity::modules::user) use user_erased::UserErased;
pub(in crate::modules::identity::modules::user) use user_lost_admin::UserLostAdmin;
pub(in crate::modules::identity::modules::user) use user_made_admin::UserMadeAdmin;
pub(in crate::modules::identity::modules::user) use user_profile_updated::UserProfileUpdated;
pub(in crate::modules::identity::modules::user) use user_subject::USER_SUBJECT;
