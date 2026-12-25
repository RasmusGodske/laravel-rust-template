//! `log_event!` writes a `tracing` line at the level it was given, with the name as the `event` field and the details as fields, and nothing is lost.

use std::sync::{Arc, Mutex};

use tracing::field::{Field, Visit};
use tracing::span::{Attributes, Id, Record};
use tracing::{Event, Level, Metadata, Subscriber};

/// One captured line: its level and every field as text.
#[derive(Debug, Default, Clone)]
struct Line {
    level: Option<Level>,
    fields: Vec<(String, String)>,
}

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

/// A subscriber that keeps every event it is given.
struct Capture(Arc<Mutex<Vec<Line>>>);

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
        self.0.lock().unwrap().push(Line {
            level: Some(*event.metadata().level()),
            fields: collected.0,
        });
    }
    fn enter(&self, _: &Id) {}
    fn exit(&self, _: &Id) {}
}

fn field<'a>(line: &'a Line, name: &str) -> Option<&'a str> {
    line.fields
        .iter()
        .find(|(field, _)| field == name)
        .map(|(_, value)| value.as_str())
}

#[test]
fn a_log_event_is_a_line_at_its_level_with_the_name_in_the_event_field_the_details_in_fields_and_the_message() {
    let lines = Arc::new(Mutex::new(Vec::new()));
    tracing::subscriber::with_default(Capture(lines.clone()), || {
        let project = "p-1";
        app::log_event!(warn, "project.sync_failed", project, "the reason is on the project");
        app::log_event!(info, "app_version.started", version = "1.2.3");
        app::log_event!(error, "build.failed");
    });
    let lines = lines.lock().unwrap();
    assert_eq!(lines.len(), 3);

    assert_eq!(lines[0].level, Some(Level::WARN));
    assert_eq!(field(&lines[0], "event"), Some("project.sync_failed"));
    assert_eq!(field(&lines[0], "project"), Some("p-1"));
    assert_eq!(field(&lines[0], "message"), Some("the reason is on the project"));

    assert_eq!(lines[1].level, Some(Level::INFO));
    assert_eq!(field(&lines[1], "event"), Some("app_version.started"));
    assert_eq!(field(&lines[1], "version"), Some("1.2.3"));

    assert_eq!(lines[2].level, Some(Level::ERROR));
    assert_eq!(field(&lines[2], "event"), Some("build.failed"));
}
