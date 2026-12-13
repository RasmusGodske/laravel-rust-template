use serde::Serialize;
use ts_rs::TS;

/// One step of the trail above a page. The last one has no link.
#[derive(Clone, Debug, Serialize, TS)]
pub struct Breadcrumb {
    pub label: String,
    pub href: Option<String>,
}

impl Breadcrumb {
    pub fn link(label: &str, href: &str) -> Self {
        Self {
            label: label.to_owned(),
            href: Some(href.to_owned()),
        }
    }

    pub fn current(label: &str) -> Self {
        Self {
            label: label.to_owned(),
            href: None,
        }
    }
}
