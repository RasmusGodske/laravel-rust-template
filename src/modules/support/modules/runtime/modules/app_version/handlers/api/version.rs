use laravel::axum::Json;

use crate::modules::support::modules::runtime::modules::app_version::data::AppVersion;
use crate::modules::support::modules::runtime::modules::app_version::data_views::AppVersionDataView;

/// The version endpoint: which build answers.
pub async fn version() -> Json<AppVersion> {
    Json(AppVersionDataView::new().view())
}
