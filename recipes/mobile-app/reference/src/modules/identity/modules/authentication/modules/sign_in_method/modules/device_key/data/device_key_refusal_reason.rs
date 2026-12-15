use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;

/// Every way an action on a phone's key can be refused.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum DeviceKeyRefusalReason {
    /// Authorization: only a person signed in as a user has phones of their own.
    UserOnly,
    /// Authorization: only the owner of a phone revokes it.
    NotOwner,
    /// A config rule: the project did not switch the method on (`AUTH_METHODS`).
    SignInDisabled,
}

impl RefusalReason for DeviceKeyRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::UserOnly => "device_key.user_only",
            Self::NotOwner => "device_key.not_owner",
            Self::SignInDisabled => "device_key.sign_in_disabled",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::UserOnly => "Only a person signed in as a user has phones of their own.".to_owned(),
            Self::NotOwner => "Only the owner of a phone can sign it out.".to_owned(),
            Self::SignInDisabled => "Signing in with the phone's key is not switched on here.".to_owned(),
        }
    }
}
