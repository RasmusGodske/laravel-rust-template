use laravel::prelude::Session;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::config::OidcSessionCheckConfig;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcCallbackOutcome, OidcCallbackQuery, OidcProviderError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::callback;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAccountCreationService, OidcAuthorizationCodeFlowService, OidcAuthorizationService, OidcProviderQueryService,
    OidcRefreshTokenCreationService, OidcRefreshTokenQueryService, OidcRefreshTokenUpdateService,
    OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::{AuthenticationSignInMethodKind, SignInDoorService, Visitor};
use crate::modules::identity::modules::user::UserUpdateOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

/// Signing in with a provider's profile, for an actor: it asks the authorization service and the method's own rule, finds or creates the account, and goes through
/// the sign-in door.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcSignInCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcSignInCreationOnBehalfService<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Where the provider with this key sends the visitor back. The account is found by the provider's key and its id for the person; at the first sign-in it is
    /// found by the verified email, or made. Not found where OpenID Connect is not switched on, or the provider cannot be used.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn callback(
        &self,
        session: &Session,
        visitor: &Visitor,
        key: &str,
        query: OidcCallbackQuery,
    ) -> laravel::Result<OidcCallbackOutcome> {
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
        let profile = match OidcAuthorizationCodeFlowService::profile(
            session,
            &provider,
            &callback_path,
            query.code.as_deref(),
            query.state.as_deref(),
        )
        .await
        {
            Ok(profile) => profile,
            Err(OidcProviderError::Denied) => return Ok(OidcCallbackOutcome::Denied),
            Err(OidcProviderError::Failed(why)) => {
                crate::log_event!(warn, "oidc.sign_in_failed", provider = %provider.key, %why);
                return Ok(OidcCallbackOutcome::Refused);
            }
            Err(OidcProviderError::NotConfigured) => return Ok(OidcCallbackOutcome::Refused),
        };
        let verified_email = profile.email.as_deref().filter(|_| profile.email_verified);
        let user_id = Self::find_or_make_account(
            self.actor,
            &provider.key,
            &profile.subject,
            verified_email,
            profile.name.as_deref(),
        )
        .await?;
        if let Some(user_id) = user_id {
            // With an admin group set, the provider's word about the group decides whether the person is an admin, at every sign-in.
            if !provider.admin_group.is_empty() {
                UserUpdateOnBehalfService::new(self.actor)
                    .follow_provider_admin(user_id, profile.groups.contains(&provider.admin_group))
                    .await
                    .map_err(laravel::Error::from)?;
            }
            // The provider brings its own second factor.
            let next = SignInDoorService::complete_with_two_factors(
                session,
                user_id,
                AuthenticationSignInMethodKind::named("oidc"),
                visitor,
            )
            .await?;
            if let Some(to) = next.destination() {
                // So that the provider can be asked later whether the person may still sign in.
                // Only where the check that uses it is on: a long-lived secret nobody uses is not kept.
                let check_is_on = laravel::config().section::<OidcSessionCheckConfig>().minutes > 0;
                if let (true, Some(token)) = (check_is_on, &profile.refresh_token) {
                    Self::remember_refresh_token(user_id, &provider.key, &profile.subject, &token.value).await?;
                }
                return Ok(OidcCallbackOutcome::SignedIn { to });
            }
        }
        SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("oidc"), user_id, visitor).await?;
        Ok(OidcCallbackOutcome::Refused)
    }

    /// Keeps the token the provider gave, in place of the one kept before for this person at this provider.
    async fn remember_refresh_token(user_id: Uuid, provider: &str, subject: &str, token: &str) -> laravel::Result<()> {
        match OidcRefreshTokenQueryService::find(provider, subject).await? {
            Some(row) => OidcRefreshTokenUpdateService::replace(row, user_id, token).await,
            None => OidcRefreshTokenCreationService::create(user_id, provider, subject, token).await,
        }
    }

    /// The account linked to the provider's key and id; else the account with the verified email, now linked; else a new one. A provider makes accounts at the first
    /// sign-in whatever the sign-up setting says: it decides who comes in.
    async fn find_or_make_account(
        actor: &Actor,
        key: &str,
        subject: &str,
        verified_email: Option<&str>,
        name: Option<&str>,
    ) -> laravel::Result<Option<Uuid>> {
        if let Some(user_id) = OidcSignInQueryService::user_for(key, subject).await? {
            return Ok(Some(user_id));
        }
        OidcAccountCreationService::from_profile(actor, key, subject, verified_email, name).await
    }
}
