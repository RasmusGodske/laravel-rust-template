use laravel::axum::http::header::{CONTENT_DISPOSITION, CONTENT_TYPE};
use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::user::data_views::UserActivityExportDataView;

pub async fn activity_export(
    actor: Actor,
    Params(id): Params<Uuid>,
) -> laravel::Result<([(laravel::axum::http::HeaderName, &'static str); 2], String)> {
    let csv = UserActivityExportDataView::new(&actor).csv(id).await?;
    Ok((
        [
            (CONTENT_TYPE, "text/csv; charset=utf-8"),
            (CONTENT_DISPOSITION, "attachment; filename=\"activity.csv\""),
        ],
        csv,
    ))
}
