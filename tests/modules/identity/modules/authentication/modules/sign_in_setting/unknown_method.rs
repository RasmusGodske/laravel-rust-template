//! A key in `AUTH_METHODS` whose module is gone is ignored and said once in the log, with the name of the variable (that the rest still works is tested with the ways).

use std::sync::{Arc, Mutex};

use laravel::testing::prelude::*;
use tracing::field::{Field, Visit};
use tracing::span::{Attributes, Id, Record};
use tracing::{Event, Metadata, Subscriber};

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
