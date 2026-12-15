use laravel::inertia::Page;
use laravel::prelude::*;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::CurrentSessionQueryService;
use crate::modules::identity::modules::authentication::modules::factor::data_views::FactorPersonFactorsDataView;

/// An admin reads one person's factors.
pub async fn person_factors_page(
    actor: Actor,
    session: Session,
    Params(user_id): Params<Uuid>,
) -> laravel::Result<Page> {
    let Some(current) = CurrentSessionQueryService::of(&session).await? else {
        return Err(laravel::abort(403));
    };
    Ok(FactorPersonFactorsDataView::new(&actor)
        .view(&current, user_id)
        .await
        .map_err(laravel::Error::from)?
        .render())
}
