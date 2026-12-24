//! How users come to exist. It does not decide who may (the on-behalf service asks the authorization service), but it runs the
//! project's own rules (`can_sign_up`, `can_invite`) first, so no caller can skip them.

use super::super::modules::magic_link::MagicLinkSignInCreationService;
use super::super::modules::password::PasswordSignInUpdateService;
use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::data::{
    RegistrationOutcome, SignInMethodRefusalReason,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::identity::modules::user::{UserCreationOnBehalfService, UserIdentityService, UserNewInput};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub struct RegistrationCreationService;

impl RegistrationCreationService {
    /// The first admin, from the command line, so an invite-only app can start. Nobody is signed in yet, so it is made as nobody.
    pub async fn create_first_admin(
        name: &str,
        email: &str,
        password: Option<&str>,
    ) -> laravel::Result<RegistrationOutcome> {
        let input: UserNewInput =
            serde_json::from_value(serde_json::json!({ "name": name, "email": email, "make_admin": true }))?;
        if UserIdentityService::find_by_email(&input.email).await?.is_some() {
            return Ok(RegistrationOutcome::Refused);
        }
        let operator = Actor::anonymous();
        let identity = UserCreationOnBehalfService::new(&operator)
            .register_first_admin(input)
            .await?;
        MagicLinkSignInCreationService::enroll(identity.id).await?;
        if let Some(password) = password {
            PasswordSignInUpdateService::set(identity.id, password).await?;
        }
        Ok(RegistrationOutcome::Created(identity.id))
    }

    /// Whether the project lets anyone create their own account (`AUTH_SIGN_UP` is `open` or `both`), whoever asks.
    pub async fn can_sign_up() -> laravel::Result<ActionCheck> {
        let settings = SignInSettingQueryService::current().await?;
        Ok(if settings.sign_up_is_open() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(SignInMethodRefusalReason::SignUpClosed)
        })
    }

    /// Whether the project lets an admin create users (`AUTH_SIGN_UP` is `invite_only` or `both`), whoever asks.
    pub async fn can_invite() -> laravel::Result<ActionCheck> {
        Ok(if SignInSettingQueryService::current().await?.invitations() {
            ActionCheck::allowed()
        } else {
            ActionCheck::refused(SignInMethodRefusalReason::InvitationsClosed)
        })
    }

    /// Someone creates their own account; refused when sign-up is closed.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) async fn sign_up(
        actor: &Actor,
        input: UserNewInput,
        password: Option<&str>,
    ) -> laravel::Result<RegistrationOutcome> {
        if !Self::can_sign_up().await?.is_allowed() {
            return Ok(RegistrationOutcome::Refused);
        }
        Self::create(actor, input, password).await
    }

    /// An admin creates a user; refused when invitations are closed.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method) async fn invite(
        actor: &Actor,
        input: UserNewInput,
    ) -> laravel::Result<RegistrationOutcome> {
        if !Self::can_invite().await?.is_allowed() {
            return Ok(RegistrationOutcome::Refused);
        }
        Self::create(actor, input, None).await
    }

    async fn create(
        actor: &Actor,
        input: UserNewInput,
        password: Option<&str>,
    ) -> laravel::Result<RegistrationOutcome> {
        if UserIdentityService::find_by_email(&input.email).await?.is_some() {
            return Ok(RegistrationOutcome::Refused);
        }
        let identity = UserCreationOnBehalfService::new(actor).register(input).await?;
        MagicLinkSignInCreationService::enroll(identity.id).await?;
        if let Some(password) = password {
            PasswordSignInUpdateService::set(identity.id, password).await?;
        }
        Ok(RegistrationOutcome::Created(identity.id))
    }
}
