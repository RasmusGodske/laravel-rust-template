use laravel::Application;
use laravel::foundation::ApplicationBuilder;

use crate::modules::mcp::announce_resource_metadata;
use crate::routes;

laravel::db::migrations!(fn migrations = "database/migrations");

pub fn configure() -> ApplicationBuilder {
    announce_resource_metadata();
    Application::configure()
        .with_migrations(migrations())
        .with_providers(|providers| {
            #[cfg(feature = "dev-tools")]
            providers.add(crate::modules::support::modules::development::modules::typegen::provider());
            providers.add(laravel_mcp::McpServiceProvider::new());
            providers.add(crate::modules::app_setting::AppSettingEnvironmentProviderService);
            providers.add(crate::modules::identity::modules::authentication::modules::sign_in_method::modules::oidc::OidcEnvironmentProviderService);
            providers.add(crate::modules::support::modules::runtime::modules::app_version::AppVersionProviderService);
            providers.add(crate::modules::support::modules::runtime::modules::app_name::AppNameProviderService);
            providers
                .add(crate::modules::support::modules::runtime::modules::protected_data::ProtectedKeyProviderService);
        })
        .with_routing(|routing, _| {
            routing.web(routes::web).api(routes::api).health("/health");
        })
        .with_errors(|errors, _| {
            errors.report_all(
                crate::modules::support::modules::runtime::modules::error_tracking::ErrorReporterService::report,
            );
        })
        .with_middleware(routes::middleware)
}

pub fn create() -> Application {
    configure().create()
}
