use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::index;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::OidcProviderCreationOnBehalfService;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::views::OidcProviderNewViewData;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingBreadcrumbQueryService;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The form that adds a provider.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderNewDataView<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcProviderNewDataView<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn view(
        &self,
    ) -> laravel::Result<OidcProviderNewViewData> {
        Ok(OidcProviderNewViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                SignInSettingBreadcrumbQueryService::crumb(),
                Breadcrumb::link(
                    &TranslationQueryService::text_now(
                        "identity-authentication-sign-in-method-oidc-providers-title",
                        &[],
                    ),
                    &RoutePathQueryService::of(index, ())?,
                ),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "identity-authentication-sign-in-method-oidc-provider-new-title",
                    &[],
                )),
            ],
            create_check: OidcProviderCreationOnBehalfService::new(self.actor)
                .create_any_check()
                .await,
        })
    }
}
