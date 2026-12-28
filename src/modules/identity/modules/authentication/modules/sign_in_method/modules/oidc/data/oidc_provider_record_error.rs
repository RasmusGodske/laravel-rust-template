use super::OidcRefusalReason;
use crate::modules::support::modules::runtime::modules::action_check::{ActionCheckRefusal, RefusalReason};

/// Why an action on a provider did not happen.
#[derive(Debug)]
pub enum OidcProviderRecordError {
    NotFound,
    /// Authorization refused it.
    Refused(ActionCheckRefusal),
    /// A value is not one the field may have: the field's name and a message for the page.
    Invalid {
        field: &'static str,
        message: String,
    },
    Framework(laravel::Error),
}

impl From<laravel::Error> for OidcProviderRecordError {
    fn from(error: laravel::Error) -> Self {
        Self::Framework(error)
    }
}

impl From<crate::modules::app_setting::AppSettingError> for OidcProviderRecordError {
    fn from(error: crate::modules::app_setting::AppSettingError) -> Self {
        Self::Framework(error.into())
    }
}

impl From<OidcProviderRecordError> for laravel::Error {
    fn from(error: OidcProviderRecordError) -> Self {
        match error {
            OidcProviderRecordError::NotFound => laravel::abort(404),
            OidcProviderRecordError::Refused(_) => laravel::abort(403),
            OidcProviderRecordError::Invalid { message, .. } => laravel::Error::msg(message),
            OidcProviderRecordError::Framework(error) => error,
        }
    }
}

impl OidcProviderRecordError {
    /// A refusal as the error of an action on a provider: a rule about a field or the switch is told to the person on the page, beside it; any other is refused.
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn of_refusal(
        refusal: ActionCheckRefusal,
    ) -> Self {
        let field = [
            (OidcRefusalReason::LastWayIn, "active"),
            (OidcRefusalReason::InvalidKey, "key"),
            (OidcRefusalReason::KeyTaken, "key"),
            (OidcRefusalReason::InvalidIssuer, "issuer"),
            (OidcRefusalReason::EmailDomainTaken, "email_domains"),
            (OidcRefusalReason::SecretNeeded, "client_secret"),
            (OidcRefusalReason::SecretNeededForNewIssuer, "client_secret"),
        ]
        .into_iter()
        .find(|(reason, _)| refusal.reason_key == reason.key())
        .map(|(_, field)| field);
        match field {
            Some(field) => Self::Invalid {
                field,
                message: refusal.message,
            },
            None => Self::Refused(refusal),
        }
    }
}
