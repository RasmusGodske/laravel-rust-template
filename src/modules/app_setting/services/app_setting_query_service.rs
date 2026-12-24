use std::collections::HashMap;

use crate::modules::app_setting::config::AppSettingEnvironment;
use crate::modules::app_setting::data::{
    AppSetting, AppSettingDeclaration, AppSettingError, AppSettingRow, AppSettingSource,
};
use crate::modules::app_setting::models::AppSettingRecord;

/// Every read of the settings, and the one rule that resolves them: the deployment's environment wins; else what an administrator saved; else the default.
/// It does not care who asks. Where a value is kept, how a secret is encrypted and how the deployment sets it are not the caller's business.
pub struct AppSettingQueryService;

impl AppSettingQueryService {
    fn declaration(name: &str) -> Result<&'static AppSettingDeclaration, AppSettingError> {
        inventory::iter::<AppSettingDeclaration>
            .into_iter()
            .find(|declaration| declaration.name == name)
            .ok_or_else(|| AppSettingError::NotDeclared(name.to_owned()))
    }

    pub(in crate::modules::app_setting) fn declared(
        name: &str,
    ) -> Result<&'static AppSettingDeclaration, AppSettingError> {
        Self::declaration(name)
    }

    fn from_deployment(declaration: &AppSettingDeclaration) -> Option<String> {
        laravel::config()
            .section::<AppSettingEnvironment>()
            .values
            .get(declaration.environment_name)
            .cloned()
    }

    async fn saved() -> laravel::Result<HashMap<String, AppSettingRecord>> {
        Ok(AppSettingRecord::query()
            .get()
            .await?
            .into_iter()
            .map(|record| (record.name.clone(), record))
            .collect())
    }

    fn resolve(declaration: &'static AppSettingDeclaration, saved: &HashMap<String, AppSettingRecord>) -> AppSetting {
        let (value, source) = if let Some(value) = Self::from_deployment(declaration) {
            (value, AppSettingSource::Deployment)
        } else if let Some(record) = saved.get(declaration.name) {
            let value = if declaration.secret {
                record.secret_value_encrypted.to_string()
            } else {
                record.value.clone()
            };
            (value, AppSettingSource::Saved)
        } else {
            (declaration.default_value.to_owned(), AppSettingSource::Default)
        };
        AppSetting {
            name: declaration.name,
            value,
            source,
            secret: declaration.secret,
        }
    }

    /// A setting as it is now. Fails only for a name no module declared, or when the database cannot be read.
    pub async fn read(name: &str) -> Result<AppSetting, AppSettingError> {
        let declaration = Self::declaration(name)?;
        Ok(Self::resolve(declaration, &Self::saved().await?))
    }

    /// Several settings at once, with one read of what was saved.
    pub async fn read_many<const N: usize>(names: [&str; N]) -> Result<[AppSetting; N], AppSettingError> {
        let saved = Self::saved().await?;
        let mut found = Vec::with_capacity(N);
        for name in names {
            found.push(Self::resolve(Self::declaration(name)?, &saved));
        }
        found
            .try_into()
            .map_err(|_| AppSettingError::NotDeclared(String::new()))
    }

    /// Whether the deployment sets a setting: then no page changes it.
    pub fn is_set_by_deployment(name: &str) -> Result<bool, AppSettingError> {
        Ok(Self::from_deployment(Self::declaration(name)?).is_some())
    }

    /// The named settings as a page shows them: where each value comes from, and the value (a secret's only as set or not).
    pub(in crate::modules::app_setting) async fn rows(names: &[&str]) -> Result<Vec<AppSettingRow>, AppSettingError> {
        let saved = Self::saved().await?;
        let mut rows = Vec::new();
        for name in names {
            let declaration = Self::declaration(name)?;
            let setting = Self::resolve(declaration, &saved);
            rows.push(AppSettingRow {
                name: declaration.name.to_owned(),
                source: setting.source.name().to_owned(),
                is_secret: declaration.secret,
                is_set: !setting.value.is_empty(),
                value: if declaration.secret {
                    String::new()
                } else {
                    setting.value
                },
                environment_name: declaration.environment_name.to_owned(),
            });
        }
        Ok(rows)
    }

    /// How many saved secrets are encrypted with a previous key.
    pub(in crate::modules::app_setting) async fn count_on_previous_key() -> laravel::Result<u64> {
        Ok(AppSettingRecord::query()
            .get()
            .await?
            .iter()
            .filter(|record| record.secret_value_encrypted.uses_previous_key())
            .count() as u64)
    }
}
