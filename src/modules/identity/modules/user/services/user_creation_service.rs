use laravel::model::create;

use crate::modules::activity::ActivityCreationService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data::UserNewInput;
use crate::modules::identity::modules::user::events::UserCreated;
use crate::modules::identity::modules::user::models::User;

/// The one place a user is created. It takes the actor only to record who did it.
pub(in crate::modules::identity::modules::user) struct UserCreationService;

impl UserCreationService {
    pub(in crate::modules::identity::modules::user) async fn create(
        actor: &Actor,
        input: UserNewInput,
    ) -> laravel::Result<User> {
        laravel::db::transaction(async |_| {
            let user = create!(User {
                name: input.name,
                email: input.email,
                is_admin: input.make_admin,
            })
            .await?;
            ActivityCreationService::record(
                actor,
                &UserCreated {
                    id: user.id.to_string(),
                },
            )
            .await?;
            Ok::<_, laravel::Error>(user)
        })
        .await
    }
}
