use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcCallbackOutcome, OidcCallbackQuery,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcSignInCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;
use crate::modules::identity::modules::authentication::public::handlers::web::security_factors;
use crate::modules::identity::modules::authentication::{CurrentSessionQueryService, Visitor};

const OIDC_CANCELLED: &str = "identity-authentication-sign-in-method-oidc-callback-sign-in-was-cancelled";
const OIDC_LINKED: &str = "identity-authentication-sign-in-method-oidc-link-linked";
const OIDC_NOT_VOUCHED: &str = "identity-authentication-sign-in-method-oidc-callback-email-not-vouched";
const OIDC_REFUSED: &str = "identity-authentication-sign-in-method-oidc-callback-that-account-is-not-linked";

/// Where the provider sends the visitor back.
pub async fn callback(
    session: Session,
    visitor: Visitor,
    Params(provider): Params<String>,
    Query(query): Query<OidcCallbackQuery>,
) -> laravel::Result<Redirect> {
    // Whoever is signed in in this browser acts (a person connecting a provider to their account); nobody signed in is a guest.
    let actor = CurrentSessionQueryService::actor_of(&session)
        .await?
        .unwrap_or_else(Actor::anonymous);
    Ok(
        match OidcSignInCreationOnBehalfService::new(&actor)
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
            // Back to the settings the person started from: told that it worked, or why it did not.
            OidcCallbackOutcome::Linked { provider } => Redirect::route(security_factors, ()).with(
                "status",
                TranslationQueryService::text_now(OIDC_LINKED, &[("provider", provider.into())]),
            ),
            OidcCallbackOutcome::LinkRefused { why, provider } => Redirect::route(security_factors, ()).with(
                "problem",
                TranslationQueryService::text_now(why, &[("provider", provider.into())]),
            ),
        },
    )
}
