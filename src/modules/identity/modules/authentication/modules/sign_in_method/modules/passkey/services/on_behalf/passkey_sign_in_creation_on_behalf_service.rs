use laravel::prelude::Session;
use serde_json::Value;

use super::super::{PasskeyAuthorizationService, PasskeySignInCreationService};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::{
    PasskeyAssertionResponse, PasskeySignInUpdateOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::factor::{FactorContext, FactorError};
use crate::modules::identity::modules::authentication::{
    AuthenticationSignInMethodKind, SignInDoorService, SignInNext, Visitor,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Signing in with a passkey. The passkey factor does the proving; this method only says who got in, and that one passkey is two factors.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) struct PasskeySignInCreationOnBehalfService<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> PasskeySignInCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    async fn allowed(&self) -> laravel::Result<bool> {
        Ok(ActionCheck::first_refusal([
            PasskeyAuthorizationService::may_sign_in_any_passkey(self.actor),
            PasskeySignInCreationService::can_sign_in().await?,
        ])
        .is_allowed())
    }

    /// The options for the browser's prompt, or nothing when the method is off.
    pub async fn options(&self) -> Result<Option<Value>, FactorError> {
        if !self.allowed().await? {
            return Ok(None);
        }
        Ok(Some(
            PasskeySignInUpdateOnBehalfService::new(self.actor).challenge().await?,
        ))
    }

    /// Verifies the passkey and starts the sign-in. One passkey, unlocked by face, finger or device code, counts as two factors.
    pub async fn sign_in(
        &self,
        session: &Session,
        visitor: &Visitor,
        response: &PasskeyAssertionResponse,
    ) -> Result<SignInNext, FactorError> {
        if !self.allowed().await? {
            return Ok(SignInNext::Refused);
        }
        let ctx = FactorContext {
            ip: visitor.ip.clone(),
            ..FactorContext::default()
        };
        let proven = PasskeySignInUpdateOnBehalfService::new(self.actor)
            .verify(&ctx, response)
            .await?;
        if let Some(user_id) = proven {
            let next = PasskeySignInCreationService::start(session, user_id, visitor).await?;
            if next != SignInNext::Refused {
                return Ok(next);
            }
        }
        SignInDoorService::record_failure(AuthenticationSignInMethodKind::named("passkey"), proven, visitor).await?;
        Ok(SignInNext::Refused)
    }
}
