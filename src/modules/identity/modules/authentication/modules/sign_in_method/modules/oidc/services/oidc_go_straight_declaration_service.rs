use crate::modules::app_setting::AppSettingDeclaration;

/// Declares the one setting that is about OpenID Connect as a whole and not about a provider: whether the sign-in page goes straight to the provider.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcGoStraightDeclarationService;

impl OidcGoStraightDeclarationService {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) const NAME:
        &'static str = "oidc.go_straight";

    fn check(value: &str) -> Option<&'static str> {
        (!["true", "false"].contains(&value))
            .then_some("identity-authentication-sign-in-method-oidc-invalid-go-straight")
    }
}

inventory::submit! {
    AppSettingDeclaration {
        name: OidcGoStraightDeclarationService::NAME,
        environment_name: "OIDC_GO_STRAIGHT",
        default_value: || "false".to_owned(),
        secret: false,
        check: OidcGoStraightDeclarationService::check,
    }
}
