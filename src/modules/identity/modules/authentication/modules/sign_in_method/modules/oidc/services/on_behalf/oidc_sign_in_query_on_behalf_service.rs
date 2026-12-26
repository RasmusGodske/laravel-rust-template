use laravel::prelude::{Redirect, Session};
use laravel::validation::InvalidInput;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::callback;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAuthorizationCodeFlowService, OidcAuthorizationService, OidcProviderQueryService, OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::public::handlers::web::sign_in_page;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Reaching a provider, for an actor: it asks the authorization service and the method's own rule first.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSignInQueryOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcSignInQueryOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Sends the visitor to the provider with this key. Not found where OpenID Connect is not switched on, or there is no such provider that can be used.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn redirect(
        &self,
        session: &Session,
        key: &str,
    ) -> laravel::Result<Redirect> {
        laravel::abort_unless(
            ActionCheck::first_refusal([
                OidcAuthorizationService::may_sign_in_any_oidc(self.actor),
                OidcSignInQueryService::can_sign_in().await?,
            ])
            .is_allowed(),
            404,
        )?;
        let provider = OidcProviderQueryService::find_active(key)
            .await?
            .ok_or_else(|| laravel::abort(404))?;
        let callback_path = RoutePathQueryService::of(callback, provider.key.clone())?;
        match OidcAuthorizationCodeFlowService::authorize_address(session, &provider, &callback_path).await {
            Ok(address) => Ok(Redirect::to(&address)),
            Err(why) => {
                crate::log_event!(warn, "oidc.sign_in_not_started", provider = %provider.key, why = ?why);
                // Never a bare error page: the person goes back to the sign-in page (on the step they were on) and is told which provider cannot be reached.
                Ok(Redirect::route(sign_in_page, ()).with_errors(InvalidInput::new().with(
                    "provider",
                    TranslationQueryService::text_now(
                        "identity-authentication-sign-in-method-oidc-provider-cannot-be-reached",
                        &[("provider", provider.label.clone().into())],
                    ),
                )))
            }
        }
    }
}
