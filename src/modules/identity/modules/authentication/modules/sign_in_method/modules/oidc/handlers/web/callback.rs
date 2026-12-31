use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::Visitor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcCallbackOutcome, OidcCallbackQuery,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcSignInCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

const OIDC_CANCELLED: &str = "identity-authentication-sign-in-method-oidc-callback-sign-in-was-cancelled";
const OIDC_NOT_VOUCHED: &str = "identity-authentication-sign-in-method-oidc-callback-email-not-vouched";
const OIDC_REFUSED: &str = "identity-authentication-sign-in-method-oidc-callback-that-account-is-not-linked";

/// Where the provider sends the visitor back.
pub async fn callback(
    session: Session,
    visitor: Visitor,
    Params(provider): Params<String>,
    Query(query): Query<OidcCallbackQuery>,
) -> laravel::Result<Redirect> {
    let guest = Actor::anonymous();
    Ok(
        match OidcSignInCreationOnBehalfService::new(&guest)
            .callback(&session, &visitor, &provider, query)
            .await?
        {
            OidcCallbackOutcome::SignedIn { to } => Redirect::to(&to),
            OidcCallbackOutcome::Denied => {
                Redirect::route(sign_in_page, ()).with("status", TranslationQueryService::text_now(OIDC_CANCELLED, &[]))
            }
            OidcCallbackOutcome::NotVouched => Redirect::route(sign_in_page, ())
                .with("status", TranslationQueryService::text_now(OIDC_NOT_VOUCHED, &[])),
            OidcCallbackOutcome::Refused => {
                Redirect::route(sign_in_page, ()).with("status", TranslationQueryService::text_now(OIDC_REFUSED, &[]))
            }
        },
    )
}
