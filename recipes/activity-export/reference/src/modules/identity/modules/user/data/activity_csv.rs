use crate::modules::activity::ActivityRow;

/// A list of activity entries as CSV, for an admin to keep or hand on. A cell that a spreadsheet would read as a formula
/// (it starts with `=`, `+`, `-`, `@`, a tab or a return) is written with a leading apostrophe, so opening the file runs nothing.
pub(in crate::modules::identity::modules::user) struct ActivityCsv;

const HEADER: &str =
    "at,event,description,principal_kind,principal_id,performer_kind,performer_id,subject_type,subject_id";

impl ActivityCsv {
    pub(in crate::modules::identity::modules::user) fn render(rows: &[ActivityRow]) -> String {
        let mut out = String::from(HEADER);
        out.push_str("\r\n");
        for row in rows {
            let cells = [
                row.at.as_str(),
                row.event_key.as_str(),
                row.description.as_str(),
                row.principal_kind.as_str(),
                row.principal_id.as_deref().unwrap_or(""),
                row.performer_kind.as_str(),
                row.performer_id.as_deref().unwrap_or(""),
                row.subject_type.as_str(),
                row.subject_id.as_str(),
            ];
            out.push_str(&cells.map(cell).join(","));
            out.push_str("\r\n");
        }
        out
    }
}

fn cell(text: &str) -> String {
    let safe = if text.starts_with(['=', '+', '-', '@', '\t', '\r']) {
        format!("'{text}")
    } else {
        text.to_owned()
    };
    if safe.contains([',', '"', '\n', '\r']) {
        format!("\"{}\"", safe.replace('"', "\"\""))
    } else {
        safe
    }
}
