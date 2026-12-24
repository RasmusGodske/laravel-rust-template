use std::collections::HashMap;

use laravel::config::{Config, Env};
use laravel::foundation::ServiceProvider;

use crate::modules::app_setting::config::AppSettingEnvironment;
use crate::modules::app_setting::data::AppSettingDeclaration;

/// Reads the deployment's environment for every declared setting, once, at start: a variable that is not empty is the deployment's word for that setting.
pub struct AppSettingEnvironmentProviderService;

impl ServiceProvider for AppSettingEnvironmentProviderService {
    fn config(&self, config: &mut Config, env: &Env) {
        let values: HashMap<String, String> = inventory::iter::<AppSettingDeclaration>
            .into_iter()
            .filter_map(|declaration| {
                let value: String = env.get(declaration.environment_name)?;
                let value = value.trim().to_owned();
                (!value.is_empty()).then(|| (declaration.environment_name.to_owned(), value))
            })
            .collect();
        config.set(AppSettingEnvironment { values });
    }
}
