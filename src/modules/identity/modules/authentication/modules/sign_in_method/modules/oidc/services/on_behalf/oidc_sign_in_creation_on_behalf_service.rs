use laravel::prelude::Session;
use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::FactorStepUpQueryOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::{
    OidcCallbackOutcome, OidcCallbackQuery, OidcProfile, OidcProviderError,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::callback;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcAccountCreationService, OidcAuthorizationCodeFlowService, OidcAuthorizationService, OidcProviderQueryService,
    OidcRefreshTokenCreationService, OidcSignInCreationService, OidcSignInQueryService,
};
use crate::modules::identity::modules::authentication::{
    AuthenticationSignInMethodKind, CurrentSessionQueryService, SignInDoorService, StepUpAction, Visitor,
};
use crate::modules::identity::modules::user::UserUpdateOnBehalfService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;

const LINK_NOT_YOU: &str = "identity-authentication-sign-in-method-oidc-link-not-you";
const LINK_VERIFY_FIRST: &str = "identity-authentication-sign-in-method-oidc-link-verify-first";
const LINK_TAKEN: &str = "identity-authentication-sign-in-method-oidc-link-taken";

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
        // A signed-in person connecting the provider to their own account: nothing is signed in, and nothing is matched by an address.
        if let Some(linking_user) = profile.linking_user.clone() {
            return Self::connect(session, &provider.key, &provider.label, &profile, &linking_user).await;
        }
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
                if let Some(grant) = &profile.grant {
                    OidcRefreshTokenCreationService::keep(
                        user_id,
                        &provider.key,
                        &profile.subject,
                        &grant.refresh_token,
                    )
                    .await?;
                }
                return Ok(OidcCallbackOutcome::SignedIn { to });
            }
        }
        SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("oidc"), user_id, visitor).await?;
        Ok(OidcCallbackOutcome::Refused)
    }

    /// The way back from a provider for a person who is connecting it to the account they are signed in to. The provider's id for the person is what is linked, and only
    /// to the user who started this in this browser and proved recently that it is them; an id that belongs to another user is not moved.
    async fn connect(
        session: &Session,
        provider_key: &str,
        provider_label: &str,
        profile: &OidcProfile,
        linking_user: &str,
    ) -> laravel::Result<OidcCallbackOutcome> {
        let signed_in = CurrentSessionQueryService::user_of(session).await?;
        let Some(user_id) = signed_in.filter(|user_id| user_id.to_string() == linking_user) else {
            return Ok(OidcCallbackOutcome::LinkRefused {
                why: LINK_NOT_YOU,
                provider: provider_label.to_owned(),
            });
        };
        let actor = Actor::user(user_id);
        let Some(current) = CurrentSessionQueryService::of(session).await? else {
            return Ok(OidcCallbackOutcome::LinkRefused {
                why: LINK_NOT_YOU,
                provider: provider_label.to_owned(),
            });
        };
        if FactorStepUpQueryOnBehalfService::new(&actor)
            .check(&current, StepUpAction::ChangeFactors)
            .await?
            .refusal
            .is_some()
        {
            return Ok(OidcCallbackOutcome::LinkRefused {
                why: LINK_VERIFY_FIRST,
                provider: provider_label.to_owned(),
            });
        }
        if let Some(existing) = OidcSignInQueryService::find(provider_key, &profile.subject).await? {
            if existing.user_id != user_id {
                crate::log_event!(warn, "oidc.link_refused", provider = %provider_key, "the provider's account is connected to another user");
                return Ok(OidcCallbackOutcome::LinkRefused {
                    why: LINK_TAKEN,
                    provider: provider_label.to_owned(),
                });
            }
        } else {
            OidcSignInCreationService::link(&actor, user_id, provider_key, &profile.subject).await?;
        }
        if let Some(grant) = &profile.grant {
            OidcRefreshTokenCreationService::keep(user_id, provider_key, &profile.subject, &grant.refresh_token)
                .await?;
        }
        Ok(OidcCallbackOutcome::Linked {
            provider: provider_label.to_owned(),
        })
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
