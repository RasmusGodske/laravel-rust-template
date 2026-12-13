use app::modules::identity::modules::actor::{Actor, Performer, Principal};
use laravel::str::uuid;

#[test]
fn a_person_acting_for_themselves_is_principal_and_performer() {
    let id = uuid();
    let actor = Actor::user(id);
    assert_eq!(actor.principal, Principal::User(id));
    assert_eq!(actor.performer, Performer::User(id));
    assert_eq!(actor.user_id(), Some(id));
}

#[test]
fn a_token_acts_with_its_owners_access_but_is_the_performer() {
    let (token, user, account) = (uuid(), uuid(), uuid());
    let of_user = Actor::api_token_of_user(token, user);
    assert_eq!(of_user.principal, Principal::User(user));
    assert_eq!(of_user.performer, Performer::ApiToken(token));
    let of_account = Actor::api_token_of_service_account(token, account);
    assert_eq!(of_account.principal, Principal::ServiceAccount(account));
    assert_eq!(of_account.user_id(), None);
}

#[test]
fn the_anonymous_visitor_acts_for_no_user_and_there_is_no_system_actor() {
    assert_eq!(Actor::anonymous().principal, Principal::Anonymous);
    assert_eq!(Actor::anonymous().performer, Performer::Anonymous);
    assert_eq!(Actor::anonymous().user_id(), None);
}
