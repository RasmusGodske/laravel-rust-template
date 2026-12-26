//! The registry of sign-in methods: each method registers once, and the registrations come back in the order they ask for.

use app::modules::identity::modules::authentication::modules::sign_in_registry::SignInRegistryQueryService;

#[test]
fn every_method_is_registered_once_and_in_the_order_it_asked_for() {
    let registrations = SignInRegistryQueryService::all();
    assert!(!registrations.is_empty());
    let mut keys: Vec<&str> = registrations.iter().map(|registration| registration.key).collect();
    let orders: Vec<u32> = registrations.iter().map(|registration| registration.order).collect();
    assert!(
        orders.windows(2).all(|pair| pair[0] <= pair[1]),
        "in the order they asked for: {orders:?}"
    );
    keys.sort_unstable();
    keys.dedup();
    assert_eq!(keys.len(), registrations.len(), "one registration for each key");
}

#[test]
fn every_registered_method_has_its_part_of_the_page_in_its_own_folder_under_its_own_key() {
    // The page finds a method's part by key in the method's own frontend folder: a registration without one would be a message instead of a way in.
    for registration in SignInRegistryQueryService::all() {
        if registration.page_data.is_none() {
            continue;
        }
        let part = format!(
            "resources/js/connected-components/modules/identity/modules/authentication/modules/sign_in_method/modules/{}/signInPart.ts",
            registration.key
        );
        let text = std::fs::read_to_string(&part)
            .unwrap_or_else(|_| panic!("`{}` has no part of the sign-in page: {part}", registration.key));
        assert!(
            text.contains(&format!("key: '{}'", registration.key)),
            "{part} must say it is the part of `{}`",
            registration.key
        );
    }
}

#[test]
fn every_registration_with_a_part_on_the_sign_up_page_has_it_in_its_own_folder_under_its_own_key() {
    for registration in SignInRegistryQueryService::all() {
        if registration.sign_up_page_data.is_none() {
            continue;
        }
        let part = format!(
            "resources/js/connected-components/modules/identity/modules/authentication/modules/sign_in_method/modules/{}/signUpPart.ts",
            registration.key
        );
        let text = std::fs::read_to_string(&part)
            .unwrap_or_else(|_| panic!("`{}` has no part of the sign-up page: {part}", registration.key));
        assert!(
            text.contains(&format!("key: '{}'", registration.key)),
            "{part} must say it is the part of `{}`",
            registration.key
        );
    }
}
