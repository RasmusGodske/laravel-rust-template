use laravel::axum::Json;
use serde_json::Value;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::web_shell::modules::mobile::services::on_behalf::AppLinkQueryOnBehalfService;

/// Apple asks here which app may open this site's links. Not found until an app is set.
pub async fn apple_app_site_association() -> laravel::Result<Json<Value>> {
    let document = AppLinkQueryOnBehalfService::new(&Actor::anonymous()).apple_app_site_association()?;
    laravel::abort_unless(document.is_some(), 404)?;
    Ok(Json(document.unwrap_or_default()))
}
