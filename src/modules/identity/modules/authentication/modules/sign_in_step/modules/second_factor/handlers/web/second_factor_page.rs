use laravel::axum::extract::Query;
use laravel::inertia::Page;
use laravel::prelude::*;

use crate::modules::identity::modules::authentication::SignInAttemptQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::SecondFactorLinkQuery;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data_views::SecondFactorDataView;

/// The page of the step. Without a sign-in in the middle there is nothing to do here: back to sign in.
pub async fn second_factor_page(
    session: Session,
    Query(query): Query<SecondFactorLinkQuery>,
) -> laravel::Result<Response> {
    let Some(attempt) = SignInAttemptQueryService::current(&session).await? else {
        return Ok(Redirect::route(sign_in_page, ()).into_response());
    };
    let page: Page = SecondFactorDataView::view(&attempt, query.link).await?.render();
    Ok(page.into_response())
}
