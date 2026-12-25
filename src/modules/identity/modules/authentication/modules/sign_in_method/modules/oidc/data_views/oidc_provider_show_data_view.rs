use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderRecordError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::index;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::{
    OidcProviderDeletionOnBehalfService, OidcProviderQueryOnBehalfService, OidcProviderUpdateOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::views::OidcProviderShowViewData;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingBreadcrumbQueryService;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The page of one provider.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderShowDataView<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcProviderShowDataView<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn view(
        &self,
        key: &str,
    ) -> Result<OidcProviderShowViewData, OidcProviderRecordError> {
        let provider = OidcProviderQueryOnBehalfService::new(self.actor).row(key).await?;
        Ok(OidcProviderShowViewData {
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
                Breadcrumb::current(&provider.label),
            ],
            update_check: OidcProviderUpdateOnBehalfService::new(self.actor)
                .update_any_check()
                .await,
            delete_check: OidcProviderDeletionOnBehalfService::new(self.actor)
                .delete_any_check()
                .await,
            provider,
        })
    }
}
