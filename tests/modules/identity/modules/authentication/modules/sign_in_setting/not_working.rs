//! A method that is on but does not work is no way in: it does not count when asking whether anyone could still sign in, or whether a method is the only way.

use app::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettings;

fn settings(not_working: &[(&str, &str)]) -> SignInSettings {
    SignInSettings {
        methods: vec!["first".to_owned(), "second".to_owned()],
        methods_on_by_their_own_rule: Vec::new(),
        sign_up_methods: vec!["second".to_owned()],
        sign_up: "open".to_owned(),
        not_working: not_working
            .iter()
            .map(|(key, why)| ((*key).to_owned(), (*why).to_owned()))
            .collect(),
    }
}

#[test]
fn a_method_that_does_not_work_is_on_but_not_a_way_in() {
    let settings = settings(&[("second", "no mail")]);
    assert!(settings.method_enabled("second"));
    assert!(!settings.method_shown("second"));
    assert_eq!(settings.why_not_working("second"), Some("no mail"));
    // With `second` not working, switching `first` off would leave nobody able to sign in; switching `second` off changes nothing.
    assert!(!settings.would_anyone_sign_in_without("first"));
    assert!(settings.would_anyone_sign_in_without("second"));
    assert!(settings.is_the_only_way_in("first"));
}

#[test]
fn signing_up_is_open_only_while_a_method_a_new_account_could_use_works() {
    assert!(settings(&[]).sign_up_is_open());
    assert!(!settings(&[("second", "no mail")]).sign_up_is_open());
}
