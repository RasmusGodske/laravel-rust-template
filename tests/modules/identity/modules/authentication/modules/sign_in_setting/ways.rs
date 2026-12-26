//! The ways to sign in that are on and work: the sign-in page gets those, in order, each with its group and data; a key whose module is gone is ignored.
//! What one method needs to work (mail for the email link, say) is tested in that method's folder.

use app::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistrySwitch,
};
use laravel::testing::prelude::*;

fn app_with_a_method_whose_module_is_gone() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,carrier_pigeon")])
        .create()
}

#[laravel::test(app = ::app::modules::support::modules::testing::create)]
async fn the_page_gets_the_ways_that_are_on_from_the_start_in_the_order_they_asked_for_each_with_its_group(
    app: Application,
) -> laravel::Result<()> {
    // What nobody said is what the registrations say: the ticked methods that are on from the start, and the ones on by a rule of their own.
    let mut wanted = Vec::new();
    for registration in SignInRegistryQueryService::all() {
        let on = match registration.switch {
            SignInRegistrySwitch::Ticked => registration.on_from_the_start,
            SignInRegistrySwitch::OwnRule(own_state) => own_state().await?,
        };
        if on && registration.page_data.is_some() {
            wanted.push(registration);
        }
    }
    assert!(!wanted.is_empty());
    let response = app.get("/auth/sign-in").await;
    let page = response.assert_inertia();
    page.has_count("ways", wanted.len());
    for (index, registration) in wanted.iter().enumerate() {
        page.equals(&format!("ways.{index}.key"), registration.key).equals(
            &format!("ways.{index}.fills_email_field"),
            registration.fills_email_field,
        );
    }
    page.equals("email_first", false)
        .equals("nothing_works", serde_json::Value::Null);
    Ok(())
}

#[laravel::test(app = app_with_a_method_whose_module_is_gone)]
async fn a_key_no_module_registers_any_more_is_ignored_and_the_rest_still_works(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .has_count("ways", 1)
        .equals("ways.0.key", "password")
        .equals("nothing_works", serde_json::Value::Null);
    Ok(())
}

#[test]
fn the_variable_the_log_names_is_the_one_the_setting_is_read_from() {
    use app::modules::app_setting::AppSettingDeclaration;
    use app::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettings;
    let declaration = inventory::iter::<AppSettingDeclaration>
        .into_iter()
        .find(|declaration| declaration.name == "sign_in.methods")
        .expect("the setting is declared");
    assert_eq!(declaration.environment_name, SignInSettings::METHODS_VARIABLE);
}

#[laravel::test(app = app_with_a_method_whose_module_is_gone)]
async fn the_ignored_key_is_not_among_the_methods_that_are_on(_app: Application) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
    let settings = SignInSettingQueryService::current().await?;
    assert_eq!(settings.methods, ["password"]);
    assert!(!settings.method_enabled("carrier_pigeon"));
    Ok(())
}
