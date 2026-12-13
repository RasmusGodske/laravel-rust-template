use crate::modules::support::modules::runtime::modules::outbound_mail::OutboundMailService;

/// The first link in a message sent to `email`.
pub async fn link_sent_to(email: &str) -> String {
    let mail = OutboundMailService::sent_to(email)
        .await
        .unwrap()
        .into_iter()
        .next()
        .expect("no mail was sent");
    mail.body
        .split_whitespace()
        .find(|word| word.starts_with("http"))
        .expect("the mail has no link")
        .to_owned()
}
