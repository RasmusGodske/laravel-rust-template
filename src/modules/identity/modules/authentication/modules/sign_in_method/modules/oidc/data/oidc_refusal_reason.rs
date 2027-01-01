use crate::modules::support::modules::runtime::modules::action_check::RefusalReason;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;

/// Every way an action of this module can be refused: a project rule in config, whoever asks.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) enum OidcRefusalReason
{
    /// A config rule: the project did not switch the OIDC method on (`AUTH_METHODS`).
    SignInDisabled,
    /// An environment rule: the fake provider exists only where the app does not run in production.
    FakeUnavailable,
    /// Authorization: only an admin manages the providers.
    NotAdmin,
    /// A rule about the provider itself: the deployment sets it, so no page changes or removes it.
    ProviderSetByDeployment,
    /// A rule about the provider itself: it is the last active one and nothing else lets people sign in, so it stays.
    LastWayIn,
    /// A rule about the provider itself: the key is lowercase words joined with underscores, starting with a letter.
    InvalidKey,
    /// A rule about the provider itself: the key is taken by another provider (the deployment's included), and people's links hang on it.
    KeyTaken,
    /// A rule about the provider itself: the issuer is a web address.
    InvalidIssuer,
    /// A rule about the provider itself: a provider is added with its client secret.
    SecretNeeded,
    /// A rule about the provider itself: one email domain belongs to at most one provider.
    EmailDomainTaken,
    /// A rule about the provider itself: the saved client secret is sent to the issuer's own origin, so an issuer on another origin needs the secret typed again.
    SecretNeededForNewIssuer,
    /// Authorization: connecting a provider to an account is for that account's own person.
    NotThatUser,
    /// A rule about the provider's account: it is connected to another user already, and is never moved.
    AccountTaken,
    /// A config rule: the check of who a provider still lets in is off, so nothing is kept for it.
    SessionCheckOff,
}

impl RefusalReason for OidcRefusalReason {
    fn key(&self) -> &'static str {
        match self {
            Self::SignInDisabled => "oidc.sign_in_disabled",
            Self::FakeUnavailable => "oidc.fake_unavailable",
            Self::NotAdmin => "oidc.not_admin",
            Self::ProviderSetByDeployment => "oidc.provider_set_by_deployment",
            Self::LastWayIn => "oidc.last_way_in",
            Self::InvalidKey => "oidc.invalid_key",
            Self::KeyTaken => "oidc.key_taken",
            Self::InvalidIssuer => "oidc.invalid_issuer",
            Self::SecretNeeded => "oidc.secret_needed",
            Self::EmailDomainTaken => "oidc.email_domain_taken",
            Self::SecretNeededForNewIssuer => "oidc.secret_needed_for_new_issuer",
            Self::NotThatUser => "oidc.not_that_user",
            Self::AccountTaken => "oidc.account_taken",
            Self::SessionCheckOff => "oidc.session_check_off",
        }
    }

    fn message(&self) -> String {
        match self {
            Self::SignInDisabled => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-oidc-refusal-reason-signing-in-with-a-provider",
                &[],
            ),
            Self::FakeUnavailable => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-oidc-refusal-reason-the-fake-provider-does-not",
                &[],
            ),
            Self::NotAdmin => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-refusal-reason-only-an-admin",
                &[],
            ),
            Self::ProviderSetByDeployment => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-refusal-reason-set-by-the-deployment",
                &[],
            ),
            Self::LastWayIn => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-last-way-in",
                &[],
            ),
            Self::InvalidKey => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-invalid-key",
                &[],
            ),
            Self::KeyTaken => {
                TranslationQueryService::text_now("identity-authentication-sign-in-method-oidc-provider-key-taken", &[])
            }
            Self::InvalidIssuer => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-invalid-issuer",
                &[],
            ),
            Self::SecretNeeded => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-secret-needed",
                &[],
            ),
            Self::EmailDomainTaken => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-email-domain-taken",
                &[],
            ),
            Self::SecretNeededForNewIssuer => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-provider-secret-needed-for-new-issuer",
                &[],
            ),
            Self::NotThatUser => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-oidc-refusal-reason-sign-in-first",
                &[],
            ),
            Self::AccountTaken => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-oidc-refusal-reason-account-taken",
                &[],
            ),
            Self::SessionCheckOff => TranslationQueryService::text_now(
                "identity-authentication-sign-in-method-oidc-oidc-refusal-reason-session-check-off",
                &[],
            ),
        }
    }
}
