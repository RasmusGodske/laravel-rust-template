//! A key in `AUTH_METHODS` whose module is gone is ignored: the rest still works, and nobody is locked out in silence.

use std::sync::{Arc, Mutex};

use laravel::testing::prelude::*;
use tracing::field::{Field, Visit};
use tracing::span::{Attributes, Id, Record};
use tracing::{Event, Metadata, Subscriber};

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
    Ok(())
}

/// The fields of one event, by name.
type Fields = Vec<(String, String)>;

/// Keeps the fields of every event it is given.
struct Capture(Arc<Mutex<Vec<Fields>>>);

#[derive(Default)]
struct Collect(Vec<(String, String)>);

impl Visit for Collect {
    fn record_debug(&mut self, field: &Field, value: &dyn std::fmt::Debug) {
        self.0.push((field.name().to_owned(), format!("{value:?}")));
    }
    fn record_str(&mut self, field: &Field, value: &str) {
        self.0.push((field.name().to_owned(), value.to_owned()));
    }
}

impl Subscriber for Capture {
    fn enabled(&self, _: &Metadata<'_>) -> bool {
        true
    }
    fn new_span(&self, _: &Attributes<'_>) -> Id {
        Id::from_u64(1)
    }
    fn record(&self, _: &Id, _: &Record<'_>) {}
    fn record_follows_from(&self, _: &Id, _: &Id) {}
    fn event(&self, event: &Event<'_>) {
        let mut collected = Collect::default();
        event.record(&mut collected);
        self.0.lock().unwrap().push(collected.0);
    }
    fn enter(&self, _: &Id) {}
    fn exit(&self, _: &Id) {}
}

fn app_with_a_key_to_say_in_the_log() -> Application {
    app::modules::support::modules::testing::configure()
        .with_envs([("AUTH_METHODS", "password,a_method_only_the_log_test_knows")])
        .create()
}

#[laravel::test(app = app_with_a_key_to_say_in_the_log)]
async fn the_ignored_key_is_said_once_in_the_log_with_the_name_of_the_variable(
    _app: Application,
) -> laravel::Result<()> {
    use app::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
    let lines = Arc::new(Mutex::new(Vec::new()));
    let _guard = tracing::subscriber::set_default(Capture(lines.clone()));
    SignInSettingQueryService::current().await?;
    SignInSettingQueryService::current().await?;
    let said: Vec<Fields> = lines
        .lock()
        .unwrap()
        .iter()
        .filter(|fields| {
            fields
                .iter()
                .any(|(name, value)| name == "event" && value.contains("unknown_method_ignored"))
        })
        .cloned()
        .collect();
    assert_eq!(said.len(), 1, "said once, however often it is read: {said:?}");
    let field = |name: &str| {
        said[0]
            .iter()
            .find(|(field, _)| field == name)
            .map(|(_, value)| value.clone())
    };
    assert_eq!(field("variable").as_deref(), Some("AUTH_METHODS"));
    assert!(field("methods").is_some_and(|methods| methods.contains("a_method_only_the_log_test_knows")));
    Ok(())
}
