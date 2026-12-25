use crate::modules::app_setting::AppSettingQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::{
    OidcGoStraightDeclarationService, OidcProviderQueryService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::{
    SignInMethodButton, SignInMethodButtonFuture, SignInMethodButtonHook,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingQueryService;

/// What the sign-in page asks of this method: a button for each provider, and whether to send the person straight to the one provider there is.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcMethodButtonService;

impl OidcMethodButtonService {
    fn buttons() -> SignInMethodButtonFuture<Vec<SignInMethodButton>> {
        Box::pin(async move {
            if !SignInSettingQueryService::current().await?.method_enabled("oidc") {
                return Ok(Vec::new());
            }
            Ok(OidcProviderQueryService::buttons()
                .await?
                .into_iter()
                .map(|button| SignInMethodButton {
                    label: button.label,
                    href: button.href,
                })
                .collect())
        })
    }

    /// Straight to the provider only when OpenID Connect is the only way in, there is exactly one provider, and the setting says so.
    fn go_straight() -> SignInMethodButtonFuture<Option<String>> {
        Box::pin(async move {
            if !SignInSettingQueryService::current().await?.is_the_only_way_in("oidc")
                || !AppSettingQueryService::read(OidcGoStraightDeclarationService::NAME)
                    .await
                    .map_err(laravel::Error::from)?
                    .is_on()
            {
                return Ok(None);
            }
            let mut buttons = OidcProviderQueryService::provider_buttons().await?;
            Ok(if buttons.len() == 1 {
                buttons.pop().map(|button| button.href)
            } else {
                None
            })
        })
    }
}

inventory::submit! {
    SignInMethodButtonHook { buttons: OidcMethodButtonService::buttons, go_straight: OidcMethodButtonService::go_straight }
}
