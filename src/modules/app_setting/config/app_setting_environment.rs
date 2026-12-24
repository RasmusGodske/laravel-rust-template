use std::collections::HashMap;

/// What the deployment's environment says about the declared settings: each variable that is not empty, by its name. Read once at start by
/// `AppSettingEnvironmentProviderService`, from the declarations.
#[derive(Clone, Debug, Default)]
pub(in crate::modules::app_setting) struct AppSettingEnvironment {
    pub values: HashMap<String, String>,
}
