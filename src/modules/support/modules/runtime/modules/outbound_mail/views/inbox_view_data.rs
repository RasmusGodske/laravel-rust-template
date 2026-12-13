use laravel::axum::response::Html;

use crate::modules::support::modules::runtime::modules::outbound_mail::data::SentMail;

/// What the local inbox page shows. A plain page, not an Inertia one: it is a developer tool, not part of the product.
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) struct InboxViewData {
    pub mails: Vec<SentMail>,
}

impl InboxViewData {
    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) fn render(&self) -> Html<String> {
        let mut page = String::from("<!doctype html><title>Local inbox</title><h1>Local inbox</h1>");
        for mail in &self.mails {
            page.push_str(&format!(
                "<article><h2>{}</h2><p>To: {}</p><pre>{}</pre></article>",
                escape(&mail.subject),
                escape(&mail.recipient),
                escape(&mail.body)
            ));
        }
        Html(page)
    }
}

fn escape(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}
