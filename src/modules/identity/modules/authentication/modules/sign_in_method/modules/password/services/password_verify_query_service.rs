use laravel::hash;
use laravel::str::Uuid;

use super::PasswordSignInQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::password::data::PasswordRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::identity::modules::user::UserIdentityService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Checking an email and a password.
pub struct PasswordVerifyQueryService;

impl PasswordVerifyQueryService {
    /// Whether password is a way to sign in here: a project switches methods on in config, whoever asks. Resetting a
    /// password is part of the same method.
    pub async fn can_sign_in() -> laravel::Result<ActionCheck> {
        if SignInSettingQueryService::current().await?.method_enabled("password") {
            Ok(ActionCheck::allowed())
        } else {
            Ok(ActionCheck::refused(PasswordRefusalReason::SignInDisabled))
        }
    }

    /// Who the email and password prove, or nothing. Wrong password and unknown email look the same
    /// and take about as long. Nothing at all when the method is switched off.
    pub async fn verify(email: &str, password: &str) -> laravel::Result<Option<Uuid>> {
        if !Self::can_sign_in().await?.is_allowed() {
            return Ok(None);
        }
        let identity = UserIdentityService::find_by_email(email).await?;
        let row = match &identity {
            Some(identity) => PasswordSignInQueryService::of_user(identity.id).await?,
            None => None,
        };
        let matches = match &row {
            Some(row) => hash::check(password, &row.password_hash).await,
            None => {
                // Nothing to compare against: hash anyway, so an unknown email takes as long as a wrong password.
                let _ = hash::make(password).await;
                false
            }
        };
        Ok(identity
            .filter(|identity| matches && !identity.disabled)
            .map(|identity| identity.id))
    }
}
