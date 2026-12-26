//! The registry of sign-in methods: each method registers once, and the registrations come back in the order they ask for.

use app::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

#[test]
fn every_method_is_registered_once_and_in_the_order_it_asked_for() {
    let keys: Vec<&str> = SignInRegistryQueryService::all()
        .iter()
        .map(|registration| registration.key)
        .collect();
    assert_eq!(keys, ["password", "magic_link", "passkey", "oidc"]);
}

#[test]
fn only_what_a_sign_up_can_use_says_so() {
    let signing_up: Vec<&str> = SignInRegistryQueryService::all()
        .iter()
        .filter(|registration| registration.signs_up)
        .map(|registration| registration.key)
        .collect();
    assert_eq!(signing_up, ["password", "magic_link"]);
}
