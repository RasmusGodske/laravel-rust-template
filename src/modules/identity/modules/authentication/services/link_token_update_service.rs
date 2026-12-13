use laravel::model::update;

use crate::modules::identity::modules::authentication::models::LinkToken;

/// The one place a link is changed: it is used.
pub(in crate::modules::identity::modules::authentication) struct LinkTokenUpdateService;

impl LinkTokenUpdateService {
    pub(in crate::modules::identity::modules::authentication) async fn mark_used(
        mut token: LinkToken,
    ) -> laravel::Result<()> {
        update!(token {
            used_at: laravel::now()
        })
        .await?;
        Ok(())
    }
}
