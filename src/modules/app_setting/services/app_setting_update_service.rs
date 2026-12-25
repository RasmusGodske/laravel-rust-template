use laravel::model::{create, update};

use crate::modules::activity::ActivityCreationService;
use crate::modules::app_setting::data::{AppSettingDeclaration, AppSettingError};
use crate::modules::app_setting::events::AppSettingChanged;
use crate::modules::app_setting::models::AppSettingRecord;
use crate::modules::app_setting::services::AppSettingQueryService;
use crate::modules::identity::modules::actor::Actor;

/// The one place a saved setting is written, with its activity entry in the same transaction.
pub(in crate::modules::app_setting) struct AppSettingUpdateService;

impl AppSettingUpdateService {
    /// The rule about a value, whoever saves it: the one its declaration names.
    pub(in crate::modules::app_setting) fn check(
        declaration: &'static AppSettingDeclaration,
        value: &str,
    ) -> Result<(), AppSettingError> {
        match (declaration.check)(value) {
            Some(text_key) => Err(AppSettingError::Invalid {
                name: declaration.name,
                text_key,
            }),
            None => Ok(()),
        }
    }

    /// Saves a value, or makes the setting's row if it has none. The entry in the activity holds the name and never the value.
    pub(in crate::modules::app_setting) async fn save(
        actor: &Actor,
        declaration: &'static AppSettingDeclaration,
        new_value: String,
    ) -> laravel::Result<()> {
        // The rules hold whoever saves: the writer runs them first. What the deployment sets is never written, and a value keeps its declaration's rule.
        if AppSettingQueryService::is_set_by_deployment(declaration.name).map_err(laravel::Error::from)? {
            return Err(laravel::Error::msg("a setting the deployment sets is never written"));
        }
        Self::check(declaration, &new_value).map_err(laravel::Error::from)?;
        laravel::db::transaction(async |_| {
            let name = declaration.name.to_owned();
            let (plain, secret) = if declaration.secret {
                (String::new(), new_value)
            } else {
                (new_value, String::new())
            };
            match AppSettingRecord::query()
                .filter(AppSettingRecord::name.eq(name.clone()))
                .first()
                .await?
            {
                Some(mut record) => {
                    update!(record {
                        value: plain,
                        secret_value_encrypted: secret
                    })
                    .await?;
                }
                None => {
                    create!(AppSettingRecord {
                        name: name.clone(),
                        value: plain,
                        secret_value_encrypted: secret
                    })
                    .await?;
                }
            }
            ActivityCreationService::record(actor, &AppSettingChanged { name }).await?;
            Ok::<_, laravel::Error>(())
        })
        .await
    }

    /// Writes the saved secrets again, which encrypts them with the current key. Resumes after `after`; answers where to resume, or nothing at the end.
    pub(in crate::modules::app_setting) async fn reencrypt_from(
        after: Option<String>,
        limit: usize,
    ) -> laravel::Result<Option<String>> {
        let after = after.and_then(|position| position.parse::<laravel::str::Uuid>().ok());
        let query = AppSettingRecord::query();
        let query = match after {
            Some(after) => query.filter(AppSettingRecord::id.gt(after)),
            None => query,
        };
        let page = query
            .order_by(AppSettingRecord::id.asc())
            .limit(limit as u64)
            .get()
            .await?;
        let last = page.last().map(|record| record.id);
        let full = page.len() == limit;
        for mut record in page {
            if record.secret_value_encrypted.uses_previous_key() {
                let plain = record.secret_value_encrypted.to_string();
                update!(record {
                    secret_value_encrypted: plain
                })
                .await?;
            }
        }
        Ok(if full { last.map(|id| id.to_string()) } else { None })
    }
}
