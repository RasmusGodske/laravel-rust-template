use laravel::prelude::Session;
use laravel::str::Uuid;

use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey::data::PasskeyRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::identity::modules::authentication::{
    AuthenticationSignInMethodKind, SignInDoorService, SignInNext, Visitor,
};
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

/// Starting a sign-in once a passkey proved who someone is.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) struct PasskeySignInCreationService;

impl PasskeySignInCreationService {
    /// Whether passkeys are a way to sign in here: a project switches methods on in config, whoever asks.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) async fn can_sign_in()
    -> laravel::Result<ActionCheck> {
        if SignInSettingQueryService::current().await?.method_enabled("passkey") {
            Ok(ActionCheck::allowed())
        } else {
            Ok(ActionCheck::refused(PasskeyRefusalReason::SignInDisabled))
        }
    }

    /// Goes through the door. One passkey, unlocked by face, finger or device code, counts as two factors.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::passkey) async fn start(
        session: &Session,
        user_id: Uuid,
        visitor: &Visitor,
    ) -> laravel::Result<SignInNext> {
        if !Self::can_sign_in().await?.is_allowed() {
            return Ok(SignInNext::Refused);
        }
        SignInDoorService::complete_with_two_factors(
            session,
            user_id,
            AuthenticationSignInMethodKind::named("passkey"),
            visitor,
        )
        .await
    }
}
