use laravel::axum::response::Html;

use crate::modules::support::modules::runtime::modules::outbound_mail::data_views::InboxDataView;

pub async fn inbox() -> laravel::Result<Html<String>> {
    Ok(InboxDataView::view().await?.render())
}
