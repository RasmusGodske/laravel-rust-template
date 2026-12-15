use laravel::str::Uuid;

use super::super::{
    AuthenticatorCodeSetupCreationService, AuthenticatorCodeTotpService, AuthenticatorSecretQueryService,
    AuthenticatorSecretUpdateService,
};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::data::AuthenticatorCodeSetup;
use crate::modules::identity::modules::authentication::modules::factor::{
    FactorContext, FactorCreationService, FactorError, FactorKind, FactorQueryService, FactorRefusalReason,
    FactorStepUpQueryOnBehalfService, FactorUseCreationService, FactorUseQueryService,
};
use crate::modules::identity::modules::authentication::{CurrentSession, StepUpAction};
use crate::modules::identity::modules::user::UserIdentityService;

/// A person adding an authenticator app: begin shows the secret, confirm proves the app has it.
pub struct AuthenticatorCodeSetupCreationOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> AuthenticatorCodeSetupCreationOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Makes a new secret (the shown one replaces any the person never confirmed). Nothing is a factor until `confirm`.
    pub async fn begin(&self) -> Result<AuthenticatorCodeSetup, FactorError> {
        let user_id = self.person()?;
        let identity = UserIdentityService::find(user_id).await?.ok_or(FactorError::NotFound)?;
        let issuer = laravel::config().app.name.clone();
        Ok(AuthenticatorCodeSetupCreationService::begin(user_id, &identity.email, &issuer).await?)
    }

    /// The person typed the code their app shows: the factor is made. With a `session` (the person is signed in) it asks them
    /// to have verified recently first; without one it is the sign-in set-up, where the caller checked they have no factor.
    pub async fn confirm(
        &self,
        session: Option<&CurrentSession>,
        ctx: &FactorContext,
        code: &str,
    ) -> Result<Uuid, FactorError> {
        let user_id = self.person()?;
        if let Some(session) = session
            && let Some(refusal) = FactorStepUpQueryOnBehalfService::new(self.actor)
                .check(session, StepUpAction::ChangeFactors)
                .await?
                .refusal
        {
            return Err(FactorError::Refused(refusal));
        }
        if FactorUseQueryService::locked(user_id).await? {
            return Err(FactorError::Refused(FactorRefusalReason::TooManyTries.refusal()));
        }
        if FactorQueryService::active_of_kind(user_id, FactorKind::AuthenticatorCode)
            .await?
            .is_some()
        {
            return Err(FactorError::Invalid);
        }
        let secret = AuthenticatorSecretQueryService::unconfirmed_of_user(user_id).await?;
        let proven = secret.as_ref().and_then(|secret| {
            let key = AuthenticatorCodeSetupCreationService::key_of(&AuthenticatorSecretQueryService::plain(secret)?);
            AuthenticatorCodeTotpService::matching_step(
                &key,
                AuthenticatorCodeTotpService::step_at(laravel::now().timestamp().as_second()),
                code.trim(),
            )
        });
        let (Some(secret), Some(step)) = (secret, proven) else {
            FactorUseCreationService::failed(
                user_id,
                None,
                FactorKind::AuthenticatorCode,
                ctx.attempt_id,
                ctx.session_id,
                ctx.ip.clone(),
            )
            .await?;
            return Err(FactorError::Invalid);
        };
        let factor_id =
            FactorCreationService::create(user_id, FactorKind::AuthenticatorCode, "Authenticator app").await?;
        AuthenticatorSecretUpdateService::confirm(secret, factor_id, step).await?;
        FactorUseCreationService::succeeded(
            user_id,
            factor_id,
            FactorKind::AuthenticatorCode,
            ctx.attempt_id,
            ctx.session_id,
            ctx.ip.clone(),
        )
        .await?;
        Ok(factor_id)
    }

    fn person(&self) -> Result<Uuid, FactorError> {
        self.actor
            .user_id()
            .ok_or_else(|| FactorError::Refused(FactorRefusalReason::PersonOnly.refusal()))
    }
}
