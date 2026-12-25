use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action on the sign-in overview can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum SignInSettingRefusalReason {
    /// Authorization: only an admin sees or changes how people sign in.
    NotAdmin,
    /// A rule about the setting itself: with no method ticked and none on by its own rule, nobody could sign in.
    NoWayIn,
}

impl RefusalReason for SignInSettingRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::NotAdmin => "sign_in_setting.not_admin",
            Self::NoWayIn => "sign_in_setting.no_way_in",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::NotAdmin => TranslationQueryService::text_now(
                "identity-authentication-sign-in-setting-refusal-reason-only-an-admin",
                &[],
            ),
            Self::NoWayIn => {
                TranslationQueryService::text_now("identity-authentication-sign-in-setting-no-way-in", &[])
            }
        }
    }
}
