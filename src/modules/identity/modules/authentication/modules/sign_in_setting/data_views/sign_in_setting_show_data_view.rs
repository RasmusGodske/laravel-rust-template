use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_registry::{
    SignInRegistryQueryService, SignInRegistrySwitch,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::data::{
    SignInSettingError, SignInSettingMethod, SignInSettingMethodPage,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::SignInSettingQueryService;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::services::on_behalf::{
    SignInSettingQueryOnBehalfService, SignInSettingUpdateOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_setting::views::SignInSettingShowViewData;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page of the sign-in settings: it composes the on-behalf services' answers and decides nothing about who may see what.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) struct SignInSettingShowDataView<'a>
{
    actor: &'a Actor,
}

impl<'a> SignInSettingShowDataView<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    /// Every method that registered itself, in the order they ask to stand in.
    async fn methods() -> laravel::Result<Vec<SignInSettingMethod>> {
        let current = SignInSettingQueryService::current().await?;
        let mut methods = Vec::new();
        for registration in SignInRegistryQueryService::all() {
            let setting = (registration.setting)();
            let (ticked, on) = match registration.switch {
                SignInRegistrySwitch::Ticked => (true, false),
                SignInRegistrySwitch::OwnRule(own_state) => (false, own_state().await?),
            };
            methods.push(SignInSettingMethod {
                key: registration.key.to_owned(),
                label: setting.label,
                page: setting.page.map(|page| SignInSettingMethodPage {
                    label: page.label,
                    href: page.href,
                }),
                ticked,
                on,
                description_when_on: setting.description_when_on,
                description_when_off: setting.description_when_off,
                why_not_working: current.why_not_working(registration.key).map(str::to_owned),
            });
        }
        Ok(methods)
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_setting) async fn view(
        &self,
    ) -> Result<SignInSettingShowViewData, SignInSettingError> {
        Ok(SignInSettingShowViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "identity-authentication-sign-in-setting-show-title",
                    &[],
                )),
            ],
            settings: SignInSettingQueryOnBehalfService::new(self.actor).rows().await?,
            methods: Self::methods().await?,
            update_check: SignInSettingUpdateOnBehalfService::new(self.actor)
                .update_any_check()
                .await,
        })
    }
}
