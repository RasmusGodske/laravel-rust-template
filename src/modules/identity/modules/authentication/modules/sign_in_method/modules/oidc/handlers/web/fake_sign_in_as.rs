use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use laravel::prelude::*;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::Visitor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcFakeChoice, OidcFakeOutcome,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcFakeLinkCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;

/// Signs in as the chosen user, linking the fake provider to them the first time.
pub async fn fake_sign_in_as(
    session: Session,
    visitor: Visitor,
    Valid(choice): Valid<OidcFakeChoice>,
) -> laravel::Result<Redirect> {
    let guest = Actor::anonymous();
    Ok(
        match OidcFakeLinkCreationOnBehalfService::new(&guest)
            .sign_in_as(&session, &visitor, &choice.email)
            .await?
        {
            OidcFakeOutcome::SignedIn { to } => Redirect::to(&to),
            OidcFakeOutcome::UnknownUser => Redirect::route(sign_in_page, ()).with(
                "status",
                TranslationQueryService::text_now(
                    "identity-authentication-sign-in-method-oidc-fake-sign-in-as-the-fake-provider-knows-no",
                    &[],
                ),
            ),
            OidcFakeOutcome::Refused => Redirect::route(sign_in_page, ()).with(
                "status",
                TranslationQueryService::text_now(
                    "identity-authentication-sign-in-method-oidc-fake-sign-in-as-that-user-cannot-sign-in",
                    &[],
                ),
            ),
        },
    )
}
