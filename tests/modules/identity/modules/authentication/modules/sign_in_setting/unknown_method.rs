//! A key in `AUTH_METHODS` whose module is gone is ignored: the rest still works, and nobody is locked out in silence.

use laravel::testing::prelude::*;

fn app_with_a_method_whose_module_is_gone() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,carrier_pigeon")])
        .create()
}

#[laravel::test(app = app_with_a_method_whose_module_is_gone)]
async fn a_key_no_module_registers_any_more_is_ignored_and_the_rest_still_works(
    app: Application,
) -> laravel::Result<()> {
    app.get("/auth/sign-in")
        .await
        .assert_inertia()
        .component("identity/authentication/sign_in_method/SignIn")
        .equals("password", true)
        .equals("magic_link", false)
        .equals("passkey", false);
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
    app.get("/app/settings/security").await.assert_redirect();
    Ok(())
}
