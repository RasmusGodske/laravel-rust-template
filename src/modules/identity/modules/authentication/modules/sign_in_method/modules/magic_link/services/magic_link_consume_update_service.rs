use laravel::str::Uuid;

use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::factor::modules::email_link::EmailLinkConsumeUpdateOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link::data::MagicLinkRefusalReason;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;
use crate::modules::support::modules::runtime::modules::action_check::ActionCheck;

pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) struct MagicLinkConsumeUpdateService;

impl MagicLinkConsumeUpdateService {
    /// Whether magic link is a way to sign in here: a project switches methods on in config, whoever asks. Asking for a link
    /// is part of the same method.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn can_sign_in()
    -> laravel::Result<ActionCheck> {
        if SignInSettingQueryService::current().await?.method_enabled("magic_link") {
            Ok(ActionCheck::allowed())
        } else {
            Ok(ActionCheck::refused(MagicLinkRefusalReason::SignInDisabled))
        }
    }

    /// Uses a link: who it proves, once. Nobody when the method is switched off.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::magic_link) async fn consume(
        secret: &str,
    ) -> laravel::Result<Option<Uuid>> {
        if !Self::can_sign_in().await?.is_allowed() {
            return Ok(None);
        }
        EmailLinkConsumeUpdateOnBehalfService::new(&Actor::anonymous())
            .consume_sign_in_link(secret)
            .await
    }
}
