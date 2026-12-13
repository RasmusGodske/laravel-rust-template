use crate::modules::support::modules::runtime::modules::outbound_mail::services::OutboundMailService;
use crate::modules::support::modules::runtime::modules::outbound_mail::views::InboxViewData;

/// The local inbox page: everything the fake mailer kept.
pub(in crate::modules::support::modules::runtime::modules::outbound_mail) struct InboxDataView;

impl InboxDataView {
    pub(in crate::modules::support::modules::runtime::modules::outbound_mail) async fn view()
    -> laravel::Result<InboxViewData> {
        Ok(InboxViewData {
            mails: OutboundMailService::all_sent().await?,
        })
    }
}
