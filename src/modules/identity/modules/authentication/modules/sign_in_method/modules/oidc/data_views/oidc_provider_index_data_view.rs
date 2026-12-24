use crate::modules::identity::modules::actor::Actor;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::data::OidcProviderRecordError;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::role_handlers::web::create;
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::services::on_behalf::{
    OidcProviderCreationOnBehalfService, OidcProviderQueryOnBehalfService, OidcProviderUpdateOnBehalfService,
};
use crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::views::OidcProviderIndexViewData;
use crate::modules::identity::modules::authentication::modules::sign_in_setting::SignInSettingBreadcrumbQueryService;
use crate::modules::settings::SettingsBreadcrumbQueryService;
use crate::modules::support::modules::runtime::modules::translation::TranslationQueryService;
use crate::modules::support::modules::runtime::modules::web_areas::RoutePathQueryService;
use crate::modules::web_shell::modules::breadcrumb::Breadcrumb;

/// The providers page: it composes the on-behalf services' answers and decides nothing about who may see what.
pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) struct OidcProviderIndexDataView<
    'a,
> {
    actor: &'a Actor,
}

impl<'a> OidcProviderIndexDataView<'a> {
    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) fn new(
        actor: &'a Actor,
    ) -> Self {
        Self { actor }
    }

    pub(in crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc) async fn view(
        &self,
    ) -> Result<OidcProviderIndexViewData, OidcProviderRecordError> {
        let query = OidcProviderQueryOnBehalfService::new(self.actor);
        Ok(OidcProviderIndexViewData {
            breadcrumbs: vec![
                SettingsBreadcrumbQueryService::crumb(),
                SignInSettingBreadcrumbQueryService::crumb(),
                Breadcrumb::current(&TranslationQueryService::text_now(
                    "identity-authentication-sign-in-method-oidc-providers-title",
                    &[],
                )),
            ],
            providers: query.rows().await?,
            go_straight: query.go_straight_row().await?,
            create_check: OidcProviderCreationOnBehalfService::new(self.actor)
                .create_any_check()
                .await,
            update_check: OidcProviderUpdateOnBehalfService::new(self.actor)
                .update_any_check()
                .await,
            create_path: RoutePathQueryService::of(create, ())?,
        })
    }
}
