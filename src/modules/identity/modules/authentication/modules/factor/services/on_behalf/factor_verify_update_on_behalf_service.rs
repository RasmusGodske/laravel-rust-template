use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::data::{
    FactorContext, FactorError, FactorKind,
};
use crate::modules::identity::modules::authentication::modules::factor::modules::authenticator_code::AuthenticatorCodeVerifyUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_code::EmailCodeVerifyUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::{
    EmailLinkRequestCreationOnBehalfService, EmailLinkVerifyUpdateOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::factor::modules::passkey::{
    PasskeyAssertionResponse, PasskeyVerifyUpdateOnBehalfService,
};

/// Proving a factor the person already has, whichever kind, wherever it is asked: at sign-in (the second-factor step) or as a
/// step-up in a session. The kind decides how; this only picks the kind. Every use and failure is written down by the kind.
pub struct FactorVerifyUpdateOnBehalfService<'a> {
    actor: &'a Actor,
}

impl<'a> FactorVerifyUpdateOnBehalfService<'a> {
    pub fn new(actor: &'a Actor) -> Self {
        Self { actor }
    }

    /// Sends the code or the link of a kind that sends one. False for a kind that sends nothing.
    pub async fn challenge(
        &self,
        kind: FactorKind,
        ctx: &FactorContext,
        link_path: &(dyn Fn(&str) -> laravel::Result<String> + Sync),
    ) -> Result<bool, FactorError> {
        match kind {
            FactorKind::EmailCode => {
                EmailCodeVerifyUpdateOnBehalfService::new(self.actor)
                    .challenge(ctx)
                    .await?;
            }
            FactorKind::EmailLink => {
                EmailLinkRequestCreationOnBehalfService::new(self.actor)
                    .send_second_factor_link(link_path)
                    .await?;
            }
            FactorKind::Passkey | FactorKind::AuthenticatorCode => return Ok(false),
        }
        Ok(true)
    }

    /// Whether what the person typed (or the secret in a link) proves a factor of this kind.
    pub async fn verify(&self, kind: FactorKind, ctx: &FactorContext, code: &str) -> Result<bool, FactorError> {
        match kind {
            FactorKind::AuthenticatorCode => {
                AuthenticatorCodeVerifyUpdateOnBehalfService::new(self.actor)
                    .verify(ctx, code)
                    .await
            }
            FactorKind::EmailCode => {
                EmailCodeVerifyUpdateOnBehalfService::new(self.actor)
                    .verify(ctx, code)
                    .await
            }
            FactorKind::EmailLink => {
                EmailLinkVerifyUpdateOnBehalfService::new(self.actor)
                    .verify(ctx, code)
                    .await
            }
            FactorKind::Passkey => Ok(false),
        }
    }

    /// The options the browser's passkey ceremony starts from.
    pub async fn passkey_options(&self) -> Result<serde_json::Value, FactorError> {
        PasskeyVerifyUpdateOnBehalfService::new(self.actor).challenge().await
    }

    /// Whether the browser's assertion proves a passkey the person has.
    pub async fn passkey_verify(
        &self,
        ctx: &FactorContext,
        assertion: &PasskeyAssertionResponse,
    ) -> Result<bool, FactorError> {
        PasskeyVerifyUpdateOnBehalfService::new(self.actor)
            .verify(ctx, assertion)
            .await
    }
}
