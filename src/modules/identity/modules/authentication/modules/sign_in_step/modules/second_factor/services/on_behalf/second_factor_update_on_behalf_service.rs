use laravel::prelude::Session;

use super::super::SecondFactorQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::config::SECOND_FACTOR_STEP;
use crate::modules::identity::modules::authentication::modules::sign_in_step::modules::second_factor::data::{AuthenticatorSetupShown, SecondFactorOutcome};
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::{SignInAttemptInfo, SignInStepCompletionService, Visitor};
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::{
    AuthenticatorCodeSetupCreationOnBehalfService, AuthenticatorCodeVerifyUpdateOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::{EmailCodeSetupCreationOnBehalfService, EmailCodeVerifyUpdateOnBehalfService};
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::{EmailLinkRequestCreationOnBehalfService, EmailLinkVerifyUpdateOnBehalfService};
use crate::modules::identity::modules::authentication::modules::factor::{FactorContext, FactorError, FactorKind};

/// What a person in the middle of a sign-in does at the step: ask for a code or link, prove one, or set a factor up when they
/// have none they can use. They act as themselves, for factor services only; nothing else is reachable without a session.
pub struct SecondFactorUpdateOnBehalfService<'a> {
    attempt: &'a SignInAttemptInfo,
    actor: Actor,
}

impl<'a> SecondFactorUpdateOnBehalfService<'a> {
    pub fn new(attempt: &'a SignInAttemptInfo) -> Self {
        Self {
            attempt,
            actor: Actor::user(attempt.user_id),
        }
    }

    fn ctx(&self, visitor: &Visitor) -> FactorContext {
        FactorContext {
            attempt_id: Some(self.attempt.id),
            session_id: None,
            ip: visitor.ip.clone(),
        }
    }

    /// Sends the code or the link of a factor the person has set up. It answers the same whether or not one exists.
    pub async fn challenge(&self, kind: &str, visitor: &Visitor, link_path: &(dyn Fn(&str) -> laravel::Result<String> + Sync)) -> Result<SecondFactorOutcome, FactorError> {
        match FactorKind::parse(kind) {
            Some(FactorKind::EmailCode) => {
                EmailCodeVerifyUpdateOnBehalfService::new(&self.actor)
                    .challenge(&self.ctx(visitor))
                    .await?;
            }
            Some(FactorKind::EmailLink) => {
                EmailLinkRequestCreationOnBehalfService::new(&self.actor)
                    .send_second_factor_link(link_path)
                    .await?;
            }
            _ => return Ok(SecondFactorOutcome::Refused),
        }
        Ok(SecondFactorOutcome::Sent)
    }

    /// Proves a factor with what the person typed (or, for a link, the secret in it). When it holds the step is done.
    pub async fn verify(
        &self,
        session: &Session,
        visitor: &Visitor,
        kind: &str,
        code: &str,
    ) -> Result<SecondFactorOutcome, FactorError> {
        let ctx = self.ctx(visitor);
        let proven = match FactorKind::parse(kind) {
            Some(kind) if kind.as_sign_in_method() == Some(self.attempt.method.as_str()) => false,
            Some(FactorKind::AuthenticatorCode) => {
                AuthenticatorCodeVerifyUpdateOnBehalfService::new(&self.actor)
                    .verify(&ctx, code)
                    .await?
            }
            Some(FactorKind::EmailCode) => {
                EmailCodeVerifyUpdateOnBehalfService::new(&self.actor)
                    .verify(&ctx, code)
                    .await?
            }
            Some(FactorKind::EmailLink) => {
                EmailLinkVerifyUpdateOnBehalfService::new(&self.actor)
                    .verify(&ctx, code)
                    .await?
            }
            _ => false,
        };
        self.passed_if(proven, session, visitor).await
    }

    /// Starts setting up a factor. Allowed only when the person has nothing they can use.
    pub async fn setup(&self, kind: &str, visitor: &Visitor) -> Result<SecondFactorOutcome, FactorError> {
        let kind = self.settable(kind).await?;
        match kind {
            Some(FactorKind::AuthenticatorCode) => {
                let shown = AuthenticatorCodeSetupCreationOnBehalfService::new(&self.actor)
                    .begin()
                    .await?;
                Ok(SecondFactorOutcome::AuthenticatorSetup(AuthenticatorSetupShown {
                    otpauth_uri: shown.otpauth_uri,
                    secret: shown.secret,
                    qr_svg: shown.qr_svg,
                }))
            }
            Some(FactorKind::EmailCode) => {
                EmailCodeSetupCreationOnBehalfService::new(&self.actor).begin().await?;
                let _ = visitor;
                Ok(SecondFactorOutcome::Sent)
            }
            _ => Ok(SecondFactorOutcome::Refused),
        }
    }

    /// The person proved the new factor with its first code: it exists now, and the step is done.
    pub async fn confirm_setup(
        &self,
        session: &Session,
        visitor: &Visitor,
        kind: &str,
        code: &str,
    ) -> Result<SecondFactorOutcome, FactorError> {
        let ctx = self.ctx(visitor);
        let created = match self.settable(kind).await? {
            Some(FactorKind::AuthenticatorCode) => AuthenticatorCodeSetupCreationOnBehalfService::new(&self.actor)
                .confirm(None, &ctx, code)
                .await
                .map(Some),
            Some(FactorKind::EmailCode) => EmailCodeSetupCreationOnBehalfService::new(&self.actor)
                .confirm(None, &ctx, code)
                .await
                .map(Some),
            _ => Ok(None),
        };
        match created {
            Ok(Some(factor_id)) => {
                crate::modules::identity::modules::authentication::modules::factor::FactorUseCreationService::succeeded(
                    self.attempt.user_id,
                    factor_id,
                    FactorKind::parse(kind).unwrap_or(FactorKind::EmailCode),
                    Some(self.attempt.id),
                    None,
                    visitor.ip.clone(),
                )
                .await?;
                self.passed_if(true, session, visitor).await
            }
            Ok(None) | Err(FactorError::Invalid) => Ok(SecondFactorOutcome::Refused),
            Err(error) => Err(error),
        }
    }

    async fn settable(&self, kind: &str) -> Result<Option<FactorKind>, FactorError> {
        let options = SecondFactorQueryService::options(self.attempt).await?;
        Ok(FactorKind::parse(kind).filter(|kind| options.setup_kinds.contains(kind)))
    }

    async fn passed_if(
        &self,
        proven: bool,
        session: &Session,
        visitor: &Visitor,
    ) -> Result<SecondFactorOutcome, FactorError> {
        if !proven {
            return Ok(SecondFactorOutcome::Refused);
        }
        let next = SignInStepCompletionService::complete(session, visitor, SECOND_FACTOR_STEP, 1).await?;
        Ok(SecondFactorOutcome::Passed(next))
    }
}
