use app::modules::identity::modules::actor::Actor;
use app::modules::identity::modules::testing::user_with_password;
use app::modules::identity::modules::user::{
    UserDeletionOnBehalfService, UserError, UserQueryOnBehalfService, UserUpdateOnBehalfService,
};
use laravel::testing::prelude::*;

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn only_an_admin_lists_changes_disables_and_erases_users(_app: Application) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let ada_id = user_with_password("ada@example.com", false).await;
    let ada = Actor::user(ada_id);
    let bob_id = user_with_password("bob@example.com", false).await;

    assert!(
        UserQueryOnBehalfService::new(&admin)
            .manage_actors_check()
            .await
            .is_allowed()
    );
    let refused = UserQueryOnBehalfService::new(&ada).manage_actors_check().await;
    assert_eq!(refused.refusal.unwrap().reason_key, "user.not_admin");
    assert!(matches!(
        UserQueryOnBehalfService::new(&ada).rows().await,
        Err(UserError::Refused(_))
    ));
    let rows = UserQueryOnBehalfService::new(&admin).rows().await.unwrap();
    for email in ["root@example.com", "ada@example.com", "bob@example.com"] {
        assert!(rows.iter().any(|row| row.email == email), "{email} is not listed");
    }

    // A person may not make themselves an admin, nor disable or erase anyone.
    assert!(matches!(
        UserUpdateOnBehalfService::new(&ada).set_admin(ada_id, true).await,
        Err(UserError::Refused(_))
    ));
    assert!(matches!(
        UserDeletionOnBehalfService::new(&ada).disable(bob_id).await,
        Err(UserError::Refused(_))
    ));
    assert!(matches!(
        UserDeletionOnBehalfService::new(&ada).erase(bob_id).await,
        Err(UserError::Refused(_))
    ));

    UserUpdateOnBehalfService::new(&admin)
        .set_admin(bob_id, true)
        .await
        .unwrap();
    assert!(
        UserQueryOnBehalfService::new(&Actor::user(bob_id))
            .manage_actors_check()
            .await
            .is_allowed()
    );
    assert!(matches!(
        UserDeletionOnBehalfService::new(&admin)
            .disable(laravel::str::uuid())
            .await,
        Err(UserError::NotFound)
    ));
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_user_menu_shows_the_admin_link_only_to_an_admin(_app: Application) -> laravel::Result<()> {
    let admin = Actor::user(user_with_password("root@example.com", true).await);
    let ada = Actor::user(user_with_password("ada@example.com", false).await);
    assert!(
        UserQueryOnBehalfService::new(&admin)
            .menu()
            .await
            .unwrap()
            .unwrap()
            .shows_admin
    );
    assert!(
        !UserQueryOnBehalfService::new(&ada)
            .menu()
            .await
            .unwrap()
            .unwrap()
            .shows_admin
    );
    assert!(
        UserQueryOnBehalfService::new(&Actor::anonymous())
            .menu()
            .await
            .unwrap()
            .is_none()
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_last_admin_cannot_lose_admin_rights_be_disabled_or_erased(_app: Application) -> laravel::Result<()> {
    let root_id = user_with_password("root@example.com", true).await;
    let root = Actor::user(root_id);

    for result in [
        UserUpdateOnBehalfService::new(&root).set_admin(root_id, false).await,
        UserDeletionOnBehalfService::new(&root).disable(root_id).await,
        UserDeletionOnBehalfService::new(&root).erase(root_id).await,
    ] {
        let Err(UserError::Refused(refusal)) = result else {
            panic!("the last admin was allowed to go");
        };
        assert_eq!(refusal.reason_key, "user.last_admin");
    }

    // With a second admin, the first may step down.
    let bob_id = user_with_password("bob@example.com", true).await;
    UserUpdateOnBehalfService::new(&root)
        .set_admin(root_id, false)
        .await
        .unwrap();
    assert!(
        UserDeletionOnBehalfService::new(&Actor::user(bob_id))
            .disable_check(bob_id)
            .await
            .unwrap()
            .refusal
            .is_some_and(|refusal| refusal.reason_key == "user.last_admin")
    );
    Ok(())
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn a_person_who_is_signed_in_cannot_use_the_providers_word_to_make_themselves_an_admin(
    _app: Application,
) -> laravel::Result<()> {
    user_with_password("root@example.com", true).await;
    let ada_id = user_with_password("ada@example.com", false).await;
    let ada = Actor::user(ada_id);

    // The providers word about the admin flag is applied by the sign-in, whose visitor is not signed in yet: a person who is signed in is refused.
    let refused = UserUpdateOnBehalfService::new(&ada)
        .follow_provider_admin(ada_id, true)
        .await;
    assert!(matches!(refused, Err(UserError::Refused(_))));
    assert!(
        !laravel::db::table("users")
            .filter(laravel::db::col("email").eq("ada@example.com"))
            .pluck::<bool>("is_admin")
            .await?[0]
    );
    // The guest of the sign-in applies it.
    UserUpdateOnBehalfService::new(&Actor::anonymous())
        .follow_provider_admin(ada_id, true)
        .await
        .unwrap();
    assert!(
        laravel::db::table("users")
            .filter(laravel::db::col("email").eq("ada@example.com"))
            .pluck::<bool>("is_admin")
            .await?[0]
    );
    Ok(())
}
